import {useMemo, useState} from 'react';
import {AlertCircle, Check, ListTodo, Plus, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState, SegmentedTabs} from '../../components/ui/Primitives';
import {formatDateID, getLocalDateString} from '../../lib/utils';

type Quadrant = 1 | 2 | 3 | 4;

interface TodoPayload {
  title: string;
  quadrant: Quadrant;
  dueDate: string;
  completed: boolean;
}

const QUADRANTS: Array<{id: Quadrant; title: string; subtitle: string; accent: string}> = [
  {
    id: 1,
    title: 'Kuadran 1: Lakukan Segera',
    subtitle: 'Penting & Mendesak',
    accent: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 2,
    title: 'Kuadran 2: Jadwalkan',
    subtitle: 'Penting · Tidak Mendesak',
    accent: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 3,
    title: 'Kuadran 3: Delegasikan',
    subtitle: 'Tidak Penting · Mendesak',
    accent: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 4,
    title: 'Kuadran 4: Eliminasi / Nanti',
    subtitle: 'Tidak Penting · Tidak Mendesak',
    accent: 'text-zinc-500 dark:text-zinc-400',
  },
];

export default function QuickTodoTool() {
  const tool = TOOL_MAP['quick-todo'];
  const {records, addRecord, updateRecord, deleteRecord} = useToolStorage<TodoPayload>(
    'quick-todo',
    'task',
  );

  const [title, setTitle] = useState('');
  const [quadrant, setQuadrant] = useState<Quadrant>(1);
  const [dueDate, setDueDate] = useState('');
  const [viewMode, setViewMode] = useState<'matrix' | 'list'>('matrix');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'done'>('all');

  const today = getLocalDateString();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addRecord({
      title: title.trim(),
      quadrant,
      dueDate,
      completed: false,
    });
    setTitle('');
    setDueDate('');
    toast.success('Tugas ditambahkan');
  };

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter === 'active') return !r.payload.completed;
      if (statusFilter === 'done') return r.payload.completed;
      return true;
    });
  }, [records, statusFilter]);

  const renderTaskRow = (rec: (typeof records)[number]) => {
    const overdue = Boolean(
      rec.payload.dueDate && !rec.payload.completed && rec.payload.dueDate < today,
    );
    return (
      <div
        key={rec.id}
        className="flex items-start justify-between gap-2.5 py-2.5 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0"
      >
        <button
          type="button"
          onClick={() => updateRecord(rec.id, {completed: !rec.payload.completed})}
          className="flex items-start gap-2.5 text-left flex-1 min-w-0"
        >
          <span
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              rec.payload.completed
                ? 'accent-bg border-transparent text-white'
                : 'border-zinc-300 dark:border-zinc-700'
            }`}
          >
            {rec.payload.completed && <Check className="w-3 h-3" />}
          </span>
          <div className="min-w-0">
            <p
              className={`text-sm font-medium ${
                rec.payload.completed
                  ? 'line-through text-zinc-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {rec.payload.title}
            </p>
            {rec.payload.dueDate && (
              <p
                className={`text-[11px] font-mono tabular-nums flex items-center gap-1 mt-0.5 ${
                  overdue ? 'text-rose-500 font-semibold' : 'text-zinc-500'
                }`}
              >
                {overdue && <AlertCircle className="w-3 h-3" />}
                <span>
                  {overdue ? 'Terlambat · ' : 'Tenggat '}
                  {formatDateID(rec.payload.dueDate)}
                </span>
              </p>
            )}
          </div>
        </button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            deleteRecord(rec.id);
            toast.success('Tugas dihapus');
          }}
          aria-label="Hapus tugas"
          className="min-h-[32px] min-w-[32px] text-zinc-400 hover:text-rose-500"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      {/* Add Task Form */}
      <Card className="p-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tugas baru (mis. Bayar Tagihan Hosting)..."
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={quadrant}
              onChange={(e) => setQuadrant(Number(e.target.value) as Quadrant)}
            >
              <option value={1}>Q1: Penting & Mendesak</option>
              <option value={2}>Q2: Penting · Tdk Mendesak</option>
              <option value={3}>Q3: Tdk Penting · Mendesak</option>
              <option value={4}>Q4: Tdk Penting · Tdk Mendesak</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="font-mono tabular-nums"
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" variant="primary" className="w-full">
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* View & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={viewMode}
          onChange={setViewMode}
          options={[
            {value: 'matrix', label: 'Matriks Eisenhower 2×2'},
            {value: 'list', label: 'Daftar Linier'},
          ]}
        />
        <SegmentedTabs
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            {value: 'all', label: `Semua (${records.length})`},
            {value: 'active', label: 'Aktif'},
            {value: 'done', label: 'Selesai'},
          ]}
        />
      </div>

      {viewMode === 'matrix' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUADRANTS.map((q) => {
            const items = filtered.filter((r) => r.payload.quadrant === q.id);
            return (
              <Card key={q.id} className="p-5 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-zinc-200 dark:border-zinc-800/80">
                  <div>
                    <h2 className={`text-sm font-semibold ${q.accent}`}>{q.title}</h2>
                    <p className="text-xs text-zinc-500">{q.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-zinc-400">
                    {items.length}
                  </span>
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">Kosong</p>
                ) : (
                  <div>{items.map(renderTaskRow)}</div>
                )}
              </Card>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="Belum ada tugas"
          description="Tambahkan tugas prioritas Anda pada formulir di atas untuk mulai mengatur jadwal."
        />
      ) : (
        <Card className="p-5">
          {filtered.map(renderTaskRow)}
        </Card>
      )}
    </div>
  );
}
