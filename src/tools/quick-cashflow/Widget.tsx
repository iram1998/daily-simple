import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight, Plus} from 'lucide-react';
import {toast} from 'sonner';
import {useToolStorage} from '../../hooks/useToolStorage';
import {Card} from '../../components/ui/Card';
import {Button} from '../../components/ui/Button';
import {Input, Label} from '../../components/ui/FormControls';
import {ModalDialog, SegmentedTabs} from '../../components/ui/Primitives';
import {
  formatRupiah,
  formatThousandInput,
  getLocalDateString,
  parseThousandInput,
} from '../../lib/utils';
import type {CashflowPayload} from './index';

export default function QuickCashflowWidget() {
  const {records, addRecord} = useToolStorage<CashflowPayload>('quick-cashflow', 'transaction');
  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');

  const today = getLocalDateString();

  const todayStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    records.forEach((r) => {
      if (r.payload.date === today) {
        if (r.payload.type === 'income') income += r.payload.amount;
        else expense += r.payload.amount;
      }
    });
    return {income, expense, balance: income - expense};
  }, [records, today]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseThousandInput(amountText);
    if (amount <= 0) return;
    await addRecord({
      type,
      amount,
      category: type === 'income' ? 'Penjualan' : 'Operasional',
      note: note.trim() || (type === 'income' ? 'Pemasukan cepat' : 'Pengeluaran cepat'),
      date: today,
    });
    setAmountText('');
    setNote('');
    setModalOpen(false);
    toast.success('Transaksi hari ini dicatat');
  };

  return (
    <>
      <Card className="p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Cashflow Hari Ini</p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                todayStats.balance >= 0
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {todayStats.balance < 0 ? '-' : ''}
              {formatRupiah(Math.abs(todayStats.balance))}
            </p>
          </div>
          <Link
            to="/tools/quick-cashflow"
            aria-label="Buka Quick Cashflow"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800/80 text-xs">
          <div>
            <p className="text-zinc-500 dark:text-zinc-400">Masuk</p>
            <p className="font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {formatRupiah(todayStats.income)}
            </p>
          </div>
          <div>
            <p className="text-zinc-500 dark:text-zinc-400">Keluar</p>
            <p className="font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
              {formatRupiah(todayStats.expense)}
            </p>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)} className="w-full">
          <Plus className="w-3.5 h-3.5" />
          <span>Catat Cepat</span>
        </Button>
      </Card>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Cashflow Hari Ini"
      >
        <form onSubmit={handleQuickAdd} className="space-y-4">
          <SegmentedTabs
            value={type}
            onChange={setType}
            className="w-full"
            options={[
              {value: 'expense', label: 'Pengeluaran'},
              {value: 'income', label: 'Pemasukan'},
            ]}
          />
          <div>
            <Label>Nominal (Rp)</Label>
            <Input
              autoFocus
              inputMode="numeric"
              value={amountText}
              onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
              placeholder="50.000"
              className="font-mono tabular-nums"
            />
          </div>
          <div>
            <Label>Catatan</Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Keterangan singkat..."
            />
          </div>
          <Button type="submit" variant="primary" className="w-full">
            Simpan
          </Button>
        </form>
      </ModalDialog>
    </>
  );
}
