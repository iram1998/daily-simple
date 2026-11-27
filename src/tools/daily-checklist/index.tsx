import {useEffect, useMemo, useRef, useState} from 'react';
import {Check, Flame, Plus, RotateCcw, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState} from '../../components/ui/Primitives';
import {getLocalDateString} from '../../lib/utils';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'anytime';

export interface ChecklistItemPayload {
  title: string;
  timeSlot: TimeSlot;
  checked: boolean;
  order: number;
}

export interface ChecklistMetaPayload {
  lastResetDate: string;
  streakCount: number;
}

const SLOT_LABELS: Record<TimeSlot, string> = {
  morning: 'Pagi',
  afternoon: 'Siang',
  evening: 'Malam',
  anytime: 'Kapan saja',
};

export default function DailyChecklistTool() {
  const tool = TOOL_MAP['daily-checklist'];
  const {records, isLoading, addRecord, updateRecord, deleteRecord} =
    useToolStorage<ChecklistItemPayload>('daily-checklist', 'item');
  const {
    records: metaRecords,
    isLoading: metaLoading,
    addRecord: addMeta,
    updateRecord: updateMeta,
  } = useToolStorage<ChecklistMetaPayload>('daily-checklist', 'meta');

  const [newTitle, setNewTitle] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('morning');
  const checkedResetRef = useRef(false);

  const meta = metaRecords[0];

  // Auto-reset logic when local date passes 00:00
  useEffect(() => {
    if (isLoading || metaLoading || checkedResetRef.current) return;
    checkedResetRef.current = true;

    const today = getLocalDateString();
    if (!meta) {
      addMeta({lastResetDate: today, streakCount: 0});
      return;
    }

    if (meta.payload.lastResetDate < today) {
      const allCompleted = records.length > 0 && records.every((r) => r.payload.checked);
      const nextStreak = allCompleted ? meta.payload.streakCount + 1 : 0;

      Promise.all([
        ...records.map((r) => updateRecord(r.id, {checked: false})),
        updateMeta(meta.id, {lastResetDate: today, streakCount: nextStreak}),
      ]).then(() => {
        if (allCompleted) {
          toast.success(`Hari baru! Streak naik menjadi ${nextStreak} hari`);
        }
      });
    }
  }, [isLoading, metaLoading, meta, records, addMeta, updateMeta, updateRecord]);

  const sortedItems = useMemo(
    () => [...records].sort((a, b) => a.payload.order - b.payload.order),
    [records],
  );

  const completedCount = sortedItems.filter((i) => i.payload.checked).length;
  const progressPct =
    sortedItems.length > 0 ? Math.round((completedCount / sortedItems.length) * 100) : 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await addRecord({
      title: newTitle.trim(),
      timeSlot,
      checked: false,
      order: records.length + 1,
    });
    setNewTitle('');
    toast.success('Rutinitas ditambahkan');
  };

  const handleManualReset = async () => {
    const allCompleted = sortedItems.length > 0 && sortedItems.every((i) => i.payload.checked);
    await Promise.all(sortedItems.map((i) => updateRecord(i.id, {checked: false})));
    if (allCompleted && meta) {
      await updateMeta(meta.id, {
        lastResetDate: getLocalDateString(),
        streakCount: meta.payload.streakCount + 1,
      });
    }
    toast.success('Semua centang rutinitas direset');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleManualReset} className="min-h-[40px]">
            <RotateCcw className="w-4 h-4" />
            <span>Reset Manual</span>
          </Button>
        }
      />

      {/* Progress & Streak */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Progress Hari Ini</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              {progressPct}%{' '}
              <span className="text-sm font-normal text-zinc-500">
                ({completedCount}/{sortedItems.length} selesai)
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-amber-600 dark:text-amber-400">
            <Flame className="w-4 h-4" />
            <span className="text-sm font-bold font-mono tabular-nums">
              {meta?.payload.streakCount ?? 0} Hari Streak
            </span>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full accent-bg transition-all duration-300"
            style={{width: `${progressPct}%`}}
          />
        </div>
      </Card>

      {/* Add Form */}
      <Card className="p-4">
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Tambah tugas harian rutin (mis. Minum Air 2 Liter)..."
            className="flex-1"
          />
          <Select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
            className="sm:w-36"
          >
            {Object.entries(SLOT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="primary" size="md">
            <Plus className="w-4 h-4" />
            <span>Tambah</span>
          </Button>
        </form>
      </Card>

      {/* Checklist List */}
      {sortedItems.length === 0 ? (
        <EmptyState
          icon={Check}
          title="Belum ada checklist harian"
          description="Tambahkan rutinitas harian Anda di atas. Daftar akan otomatis direset ke belum dicentang setiap melewati pukul 00:00."
        />
      ) : (
        <Card className="divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
          {sortedItems.map((item) => {
            const checked = item.payload.checked;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => updateRecord(item.id, {checked: !checked})}
                  className="flex items-center gap-3.5 flex-1 min-w-0 text-left min-h-[36px]"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'accent-bg border-transparent text-white'
                        : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        checked
                          ? 'line-through text-zinc-400 dark:text-zinc-500'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {item.payload.title}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {SLOT_LABELS[item.payload.timeSlot]}
                    </p>
                  </div>
                </button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    deleteRecord(item.id);
                    toast.success('Rutinitas dihapus');
                  }}
                  aria-label="Hapus rutinitas"
                  className="text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
