import Dexie, {type Table} from 'dexie';
import type {BackupPayload, ToolRecord} from './types';

export interface UserPreference {
  key: string;
  value: unknown;
}

export class DailyToolboxDB extends Dexie {
  preferences!: Table<UserPreference, string>;
  toolRecords!: Table<ToolRecord<unknown>, string>;

  constructor() {
    super('DailyToolboxDB');
    this.version(1).stores({
      preferences: 'key',
      toolRecords: 'id, toolId, recordType, isDeleted, updatedAt, [toolId+recordType]',
    });
  }
}

export const db = new DailyToolboxDB();

export async function exportDatabaseToJSON(): Promise<BackupPayload> {
  const [preferences, allRecords] = await Promise.all([
    db.preferences.toArray(),
    db.toolRecords.toArray(),
  ]);

  const activeRecords = allRecords.filter((r) => !r.isDeleted);

  return {
    app: 'daily-toolbox',
    version: 1,
    exportedAt: new Date().toISOString(),
    preferences,
    toolRecords: activeRecords,
  };
}

export async function importDatabaseFromJSON(
  raw: unknown,
  mode: 'merge' | 'replace',
): Promise<{importedRecords: number; importedPreferences: number}> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Format file JSON tidak valid.');
  }

  const data = raw as Partial<BackupPayload>;
  if (data.app !== 'daily-toolbox') {
    throw new Error('File bukan backup resmi dari Daily Mini Toolbox (kunci app tidak cocok).');
  }

  const incomingPrefs = Array.isArray(data.preferences) ? data.preferences : [];
  const incomingRecords = Array.isArray(data.toolRecords) ? data.toolRecords : [];

  if (mode === 'replace') {
    await db.transaction('rw', db.preferences, db.toolRecords, async () => {
      await db.preferences.clear();
      await db.toolRecords.clear();
      if (incomingPrefs.length > 0) {
        await db.preferences.bulkPut(incomingPrefs);
      }
      if (incomingRecords.length > 0) {
        await db.toolRecords.bulkPut(incomingRecords);
      }
    });
    return {
      importedRecords: incomingRecords.length,
      importedPreferences: incomingPrefs.length,
    };
  }

  let importedRecords = 0;
  let importedPreferences = 0;

  await db.transaction('rw', db.preferences, db.toolRecords, async () => {
    for (const pref of incomingPrefs) {
      if (pref && typeof pref.key === 'string') {
        await db.preferences.put(pref);
        importedPreferences += 1;
      }
    }

    for (const record of incomingRecords) {
      if (!record || typeof record.id !== 'string' || typeof record.toolId !== 'string') {
        continue;
      }
      const existing = await db.toolRecords.get(record.id);
      if (!existing || new Date(record.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        await db.toolRecords.put(record);
        importedRecords += 1;
      }
    }
  });

  return {importedRecords, importedPreferences};
}

export async function resetAllLocalData(): Promise<void> {
  await db.transaction('rw', db.preferences, db.toolRecords, async () => {
    await db.preferences.clear();
    await db.toolRecords.clear();
  });
}

export async function getDatabaseStats(): Promise<{
  activeRecords: number;
  totalRecords: number;
  preferencesCount: number;
  estimatedBytes: number;
  quotaBytes: number | null;
}> {
  const [allRecords, preferencesCount] = await Promise.all([
    db.toolRecords.toArray(),
    db.preferences.count(),
  ]);

  const activeRecords = allRecords.filter((r) => !r.isDeleted).length;
  let estimatedBytes = new Blob([JSON.stringify(allRecords)]).size;
  let quotaBytes: number | null = null;

  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      if (typeof estimate.usage === 'number' && estimate.usage > estimatedBytes) {
        estimatedBytes = estimate.usage;
      }
      if (typeof estimate.quota === 'number') {
        quotaBytes = estimate.quota;
      }
    } catch {
      // Fallback to JSON size estimate
    }
  }

  return {
    activeRecords,
    totalRecords: allRecords.length,
    preferencesCount,
    estimatedBytes,
    quotaBytes,
  };
}
