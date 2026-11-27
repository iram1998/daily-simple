import {useMemo, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card, CardContent, CardHeader, CardTitle} from '../../components/ui/Card';
import {Input, Label} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton} from '../../components/ui/Primitives';
import {formatRupiah, formatThousandInput, parseThousandInput} from '../../lib/utils';

interface Denomination {
  value: number;
  type: 'kertas' | 'koin';
  label: string;
}

const DENOMINATIONS: Denomination[] = [
  {value: 100000, type: 'kertas', label: 'Rp 100.000'},
  {value: 75000, type: 'kertas', label: 'Rp 75.000'},
  {value: 50000, type: 'kertas', label: 'Rp 50.000'},
  {value: 20000, type: 'kertas', label: 'Rp 20.000'},
  {value: 10000, type: 'kertas', label: 'Rp 10.000'},
  {value: 5000, type: 'kertas', label: 'Rp 5.000'},
  {value: 2000, type: 'kertas', label: 'Rp 2.000'},
  {value: 1000, type: 'kertas', label: 'Rp 1.000 (Kertas)'},
  {value: 500, type: 'koin', label: 'Rp 500 (Koin)'},
  {value: 200, type: 'koin', label: 'Rp 200 (Koin)'},
  {value: 100, type: 'koin', label: 'Rp 100 (Koin)'},
];

export default function CashCounterTool() {
  const tool = TOOL_MAP['cash-counter'];
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [targetSaldoText, setTargetSaldoText] = useState('');

  const targetSaldo = parseThousandInput(targetSaldoText);

  const summary = useMemo(() => {
    let totalKertas = 0;
    let totalKoin = 0;
    let jumlahLembar = 0;
    let jumlahKeping = 0;

    DENOMINATIONS.forEach((d) => {
      const qty = counts[d.value] || 0;
      const sub = d.value * qty;
      if (d.type === 'kertas') {
        totalKertas += sub;
        jumlahLembar += qty;
      } else {
        totalKoin += sub;
        jumlahKeping += qty;
      }
    });

    const grandTotal = totalKertas + totalKoin;
    const diff = targetSaldo > 0 ? grandTotal - targetSaldo : 0;

    return {totalKertas, totalKoin, jumlahLembar, jumlahKeping, grandTotal, diff};
  }, [counts, targetSaldo]);

  const handleQtyChange = (denom: number, raw: string) => {
    const num = Math.max(0, parseInt(raw.replace(/[^\d]/g, ''), 10) || 0);
    setCounts((prev) => ({...prev, [denom]: num}));
  };

  const handleReset = () => {
    setCounts({});
    setTargetSaldoText('');
  };

  const waReport = useMemo(() => {
    const now = new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date());
    const lines = [
      `*LAPORAN HITUNG UANG KASIR*`,
      `Waktu: ${now}`,
      `-------------------------`,
    ];

    DENOMINATIONS.forEach((d) => {
      const qty = counts[d.value] || 0;
      if (qty > 0) {
        lines.push(`${d.label} x ${qty} = ${formatRupiah(d.value * qty)}`);
      }
    });

    lines.push(`-------------------------`);
    lines.push(`Total Kertas (${summary.jumlahLembar} lbr): ${formatRupiah(summary.totalKertas)}`);
    lines.push(`Total Koin (${summary.jumlahKeping} kpg): ${formatRupiah(summary.totalKoin)}`);
    lines.push(`*GRAND TOTAL: ${formatRupiah(summary.grandTotal)}*`);

    if (targetSaldo > 0) {
      lines.push(`Target Saldo: ${formatRupiah(targetSaldo)}`);
      const status =
        summary.diff === 0
          ? 'KLOP (Pas)'
          : summary.diff > 0
            ? `LEBIH ${formatRupiah(summary.diff)}`
            : `KURANG ${formatRupiah(Math.abs(summary.diff))}`;
      lines.push(`Status: ${status}`);
    }

    return lines.join('\n');
  }, [counts, summary, targetSaldo]);

  return (
    <div>
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleReset} className="min-h-[40px]">
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Denomination Table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Input Pecahan Rupiah</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {DENOMINATIONS.map((d) => {
              const qty = counts[d.value] || 0;
              const subtotal = qty * d.value;
              return (
                <div
                  key={d.value}
                  className="grid grid-cols-12 items-center gap-3 py-2 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0"
                >
                  <div className="col-span-5 sm:col-span-4">
                    <p className="text-sm font-medium font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {d.label}
                    </p>
                  </div>
                  <div className="col-span-3 sm:col-span-4 flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={qty === 0 ? '' : qty}
                      onChange={(e) => handleQtyChange(d.value, e.target.value)}
                      placeholder="0"
                      className="font-mono tabular-nums text-right min-h-[40px]"
                    />
                    <span className="hidden sm:inline text-xs text-zinc-400 whitespace-nowrap">
                      {d.type === 'kertas' ? 'lbr' : 'kpg'}
                    </span>
                  </div>
                  <div className="col-span-4 text-right font-mono tabular-nums text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    {formatRupiah(subtotal)}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Right: Summary & Target */}
        <div className="space-y-4">
          <Card className="p-5 space-y-5">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Grand Total Fisik</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                {formatRupiah(summary.grandTotal)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Uang Kertas ({summary.jumlahLembar})
                </p>
                <p className="text-sm font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {formatRupiah(summary.totalKertas)}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Uang Koin ({summary.jumlahKeping})
                </p>
                <p className="text-sm font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {formatRupiah(summary.totalKoin)}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 space-y-3">
              <div>
                <Label htmlFor="target-saldo">Target Saldo Kasir (Opsional)</Label>
                <Input
                  id="target-saldo"
                  inputMode="numeric"
                  value={targetSaldoText}
                  onChange={(e) => setTargetSaldoText(formatThousandInput(e.target.value))}
                  placeholder="Contoh: 1.500.000"
                  className="font-mono tabular-nums"
                />
              </div>

              {targetSaldo > 0 && (
                <div
                  className={`rounded-xl p-3.5 border text-sm ${
                    summary.diff === 0
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : summary.diff > 0
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <p className="text-xs font-medium">
                    {summary.diff === 0
                      ? 'Status: Klop / Pas'
                      : summary.diff > 0
                        ? 'Status: Kelebihan Saldo'
                        : 'Status: Selisih Kurang'}
                  </p>
                  <p className="text-lg font-bold font-mono tabular-nums mt-0.5">
                    {summary.diff > 0 ? '+' : summary.diff < 0 ? '-' : ''}
                    {formatRupiah(Math.abs(summary.diff))}
                  </p>
                </div>
              )}
            </div>

            <CopyButton
              text={waReport}
              label="Salin Laporan WA"
              variant="primary"
              size="lg"
              className="w-full"
              toastMessage="Laporan kasir WA berhasil disalin"
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
