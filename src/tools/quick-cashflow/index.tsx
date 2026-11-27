import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {Download, Plus, Trash2, TrendingDown, TrendingUp, Wallet} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState, SegmentedTabs} from '../../components/ui/Primitives';
import {downloadCSV} from '../../lib/exportUtils';
import {
  formatDateID,
  formatRupiah,
  formatThousandInput,
  getLocalDateString,
  parseThousandInput,
} from '../../lib/utils';

export interface CashflowPayload {
  type: 'income' | 'expense';
  amount: number;
  category: string;
  note: string;
  date: string;
}

const CATEGORIES = ['Penjualan', 'Makan', 'Bahan Baku', 'Operasional', 'Transport', 'Custom'];

export default function QuickCashflowTool() {
  const tool = TOOL_MAP['quick-cashflow'];
  const {records, addRecord, deleteRecord} = useToolStorage<CashflowPayload>(
    'quick-cashflow',
    'transaction',
  );

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState('Makan');
  const [customCategory, setCustomCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => getLocalDateString());
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'all'>('month');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseThousandInput(amountText);
    if (amount <= 0) {
      toast.error('Masukkan nominal transaksi lebih dari 0');
      return;
    }
    const finalCat = category === 'Custom' ? customCategory.trim() || 'Lainnya' : category;
    await addRecord({
      type,
      amount,
      category: finalCat,
      note: note.trim() || finalCat,
      date: date || getLocalDateString(),
    });
    setAmountText('');
    setNote('');
    toast.success(`${type === 'income' ? 'Pemasukan' : 'Pengeluaran'} dicatat`);
  };

  const filteredRecords = useMemo(() => {
    const today = getLocalDateString();
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    const weekAgoStr = getLocalDateString(weekAgo);
    const monthPrefix = today.slice(0, 7);

    return records.filter((rec) => {
      const d = rec.payload.date;
      if (range === 'today') return d === today;
      if (range === 'week') return d >= weekAgoStr && d <= today;
      if (range === 'month') return d.startsWith(monthPrefix);
      return true;
    });
  }, [records, range]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    filteredRecords.forEach((r) => {
      if (r.payload.type === 'income') income += r.payload.amount;
      else expense += r.payload.amount;
    });
    return {income, expense, net: income - expense};
  }, [filteredRecords]);

  const chartData = useMemo(() => {
    const grouped: Record<string, {date: string; Pemasukan: number; Pengeluaran: number}> = {};
    filteredRecords.forEach((r) => {
      const d = r.payload.date;
      if (!grouped[d]) {
        grouped[d] = {date: d.slice(5), Pemasukan: 0, Pengeluaran: 0};
      }
      if (r.payload.type === 'income') grouped[d].Pemasukan += r.payload.amount;
      else grouped[d].Pengeluaran += r.payload.amount;
    });
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val)
      .slice(-14);
  }, [filteredRecords]);

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      toast.error('Tidak ada transaksi untuk diekspor');
      return;
    }
    downloadCSV(
      ['Tanggal', 'Tipe', 'Kategori', 'Catatan', 'Nominal'],
      filteredRecords.map((r) => [
        r.payload.date,
        r.payload.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        r.payload.category,
        r.payload.note,
        r.payload.amount,
      ]),
      `cashflow-${range}-${getLocalDateString()}.csv`,
    );
    toast.success('Laporan CSV berhasil diunduh');
  };

  return (
    <div className="space-y-6">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleExportCsv} className="min-h-[40px]">
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </Button>
        }
      />

      {/* Filter & Summary Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs
          value={range}
          onChange={setRange}
          options={[
            {value: 'today', label: 'Hari Ini'},
            {value: 'week', label: 'Minggu Ini'},
            {value: 'month', label: 'Bulan Ini'},
            {value: 'all', label: 'Semua'},
          ]}
        />
        <span className="text-xs font-mono tabular-nums text-zinc-500">
          {filteredRecords.length} transaksi ditampilkan
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Total Pemasukan</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1.5">
            {formatRupiah(totals.income)}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Total Pengeluaran</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1.5">
            {formatRupiah(totals.expense)}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Net Saldo</span>
            <Wallet className="w-4 h-4 accent-text" />
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
              totals.net >= 0
                ? 'text-zinc-900 dark:text-zinc-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {totals.net < 0 ? '-' : ''}
            {formatRupiah(Math.abs(totals.net))}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Catat Transaksi */}
        <Card className="lg:col-span-4 p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Catat Transaksi Baru
            </h2>

            <SegmentedTabs
              value={type}
              onChange={(val) => {
                setType(val);
                if (val === 'income' && category === 'Makan') setCategory('Penjualan');
                if (val === 'expense' && category === 'Penjualan') setCategory('Makan');
              }}
              className="w-full"
              options={[
                {value: 'expense', label: 'Pengeluaran'},
                {value: 'income', label: 'Pemasukan'},
              ]}
            />

            <div>
              <Label htmlFor="cf-amount">Nominal (Rp)</Label>
              <Input
                id="cf-amount"
                inputMode="numeric"
                value={amountText}
                onChange={(e) => setAmountText(formatThousandInput(e.target.value))}
                placeholder="100.000"
                className="font-mono tabular-nums text-base"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cf-cat">Kategori</Label>
                <Select id="cf-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="cf-date">Tanggal</Label>
                <Input
                  id="cf-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            {category === 'Custom' && (
              <div>
                <Label htmlFor="cf-custom-cat">Nama Kategori Custom</Label>
                <Input
                  id="cf-custom-cat"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Contoh: Listrik / Gaji"
                />
              </div>
            )}

            <div>
              <Label htmlFor="cf-note">Catatan Singkat</Label>
              <Input
                id="cf-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Pesanan Nasi Goreng 10 Porsi"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              <Plus className="w-4 h-4" />
              <span>Simpan Transaksi</span>
            </Button>
          </form>
        </Card>

        {/* Chart & History Table */}
        <div className="lg:col-span-8 space-y-5">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
              Grafik Arus Kas
            </h2>
            {chartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-xs text-zinc-500">
                Grafik akan muncul setelah ada transaksi pada rentang waktu ini.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.18)" vertical={false} />
                    <XAxis dataKey="date" tick={{fontSize: 11, fill: '#71717a'}} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{fontSize: 11, fill: '#71717a'}}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#18181b',
                        borderColor: '#27272a',
                        borderRadius: 12,
                        fontSize: 12,
                        color: '#f4f4f5',
                      }}
                      formatter={(val: unknown) => formatRupiah(Number(val) || 0)}
                    />
                    <Bar dataKey="Pemasukan" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Pengeluaran" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Riwayat Transaksi
            </h2>
            {filteredRecords.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="Belum ada transaksi di periode ini"
                description="Catat pemasukan atau pengeluaran pertama Anda pada formulir di samping."
              />
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {filteredRecords.map((rec) => {
                  const isInc = rec.payload.type === 'income';
                  return (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {rec.payload.note}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {rec.payload.category} · {formatDateID(rec.payload.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-sm font-semibold font-mono tabular-nums ${
                            isInc
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isInc ? '+' : '-'}
                          {formatRupiah(rec.payload.amount)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            deleteRecord(rec.id);
                            toast.success('Transaksi dihapus');
                          }}
                          aria-label="Hapus transaksi"
                          className="min-h-[34px] min-w-[34px] text-zinc-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
