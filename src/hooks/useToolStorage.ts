import {useLiveQuery} from 'dexie-react-hooks';
import {db} from '../core/db';
import type {ToolRecord} from '../core/types';

export function useToolStorage<T>(toolId: string, recordType = 'default') {
  const rawRecords = useLiveQuery(
    async () => {
      const items = await db.toolRecords
        .where('[toolId+recordType]')
        .equals([toolId, recordType])
        .filter((record) => !record.isDeleted)
        .sortBy('createdAt');
      return items.reverse() as ToolRecord<T>[];
    },
    [toolId, recordType],
  );

  const records: ToolRecord<T>[] = rawRecords ?? [];
  const isLoading = rawRecords === undefined;

  const addRecord = async (payload: T): Promise<string> => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const now = new Date().toISOString();
    const newRecord: ToolRecord<T> = {
      id,
      toolId,
      recordType,
      payload,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.toolRecords.put(newRecord as ToolRecord<unknown>);
    return id;
  };

  const updateRecord = async (id: string, payload: Partial<T>): Promise<void> => {
    const existing = await db.toolRecords.get(id);
    if (!existing) return;
    const now = new Date().toISOString();
    const mergedPayload =
      typeof existing.payload === 'object' &&
      existing.payload !== null &&
      typeof payload === 'object' &&
      payload !== null
        ? {...(existing.payload as Record<string, unknown>), ...(payload as Record<string, unknown>)}
        : payload;
    await db.toolRecords.update(id, {
      payload: mergedPayload,
      updatedAt: now,
    });
  };

  const deleteRecord = async (id: string): Promise<void> => {
    const now = new Date().toISOString();
    await db.toolRecords.update(id, {
      isDeleted: true,
      updatedAt: now,
    });
  };

  const clearRecords = async (): Promise<void> => {
    const items = await db.toolRecords
      .where('[toolId+recordType]')
      .equals([toolId, recordType])
      .filter((r) => !r.isDeleted)
      .toArray();

    const now = new Date().toISOString();
    await Promise.all(
      items.map((item) => db.toolRecords.update(item.id, {isDeleted: true, updatedAt: now})),
    );
  };

  return {records, isLoading, addRecord, updateRecord, deleteRecord, clearRecords};
}
