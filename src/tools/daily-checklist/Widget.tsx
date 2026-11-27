import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight, Check} from 'lucide-react';
import {useToolStorage} from '../../hooks/useToolStorage';
import {Card} from '../../components/ui/Card';
import type {ChecklistItemPayload} from './index';

export default function DailyChecklistWidget() {
  const {records, updateRecord} = useToolStorage<ChecklistItemPayload>('daily-checklist', 'item');

  const sorted = useMemo(
    () => [...records].sort((a, b) => a.payload.order - b.payload.order),
    [records],
  );
  const doneCount = sorted.filter((i) => i.payload.checked).length;
  const pct = sorted.length > 0 ? Math.round((doneCount / sorted.length) * 100) : 0;
  const top3 = sorted.slice(0, 3);

  return (
    <Card className="p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Daily Checklist</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
            {pct}%
          </p>
        </div>
        <Link
          to="/tools/daily-checklist"
          aria-label="Buka Daily Checklist"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div className="h-full accent-bg transition-all duration-200" style={{width: `${pct}%`}} />
      </div>

      {top3.length === 0 ? (
        <Link
          to="/tools/daily-checklist"
          className="text-xs text-zinc-500 hover:accent-text py-2"
        >
          + Tambah rutinitas harian Anda
        </Link>
      ) : (
        <div className="space-y-1.5 pt-1">
          {top3.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => updateRecord(item.id, {checked: !item.payload.checked})}
              className="w-full flex items-center gap-2.5 text-left py-1 rounded-lg hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50 transition-colors"
            >
              <span
                className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${
                  item.payload.checked
                    ? 'accent-bg border-transparent text-white'
                    : 'border-zinc-300 dark:border-zinc-700'
                }`}
              >
                {item.payload.checked && <Check className="w-3 h-3" />}
              </span>
              <span
                className={`text-xs truncate ${
                  item.payload.checked
                    ? 'line-through text-zinc-400'
                    : 'text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {item.payload.title}
              </span>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
