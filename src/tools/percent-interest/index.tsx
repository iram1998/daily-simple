import {useMemo, useState} from 'react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card, CardContent, CardHeader, CardTitle} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {SegmentedTabs} from '../../components/ui/Primitives';
import {formatNumber, formatRupiah, formatThousandInput, parseThousandInput} from '../../lib/utils';

interface InstallmentRow {
  month: number;
  principal: number;
  interest: number;
  totalPayment: number;
  remainingBalance: number;
}

export default function PercentInterestTool() {
  const tool = TOOL_MAP['percent-interest'];
  const [activeTab, setActiveTab] = useState<'percent' | 'loan'>('percent');

  // Percentage 3 modes
  const [p1X, setP1X] = useState('15');
  const [p1Y, setP1Y] = useState('250000');

  const [p2X, setP2X] = useState('35');
  const [p2Y, setP2Y] = useState('140');

  const [p3X, setP3X] = useState('120000');
  const [p3Y, setP3Y] = useState('150000');

  // Loan / Interest
  const [principalText, setPrincipalText] = useState('12.000.000');
  const [annualRate, setAnnualRate] = useState('12');
  const [tenorValue, setTenorValue] = useState('12');
  const [tenorUnit, setTenorUnit] = useState<'months' | 'years'>('months');
  const [method, setMethod] = useState<'flat' | 'effective'>('flat');

  const r1 = ((parseFloat(p1X) || 0) / 100) * (parseFloat(p1Y) || 0);
  const r2 = (parseFloat(p2Y) || 0) !== 0 ? ((parseFloat(p2X) || 0) / (parseFloat(p2Y) || 1)) * 100 : 0;
  const r3 =
    (parseFloat(p3X) || 0) !== 0
      ? (((parseFloat(p3Y) || 0) - (parseFloat(p3X) || 0)) / Math.abs(parseFloat(p3X) || 1)) * 100
      : 0;

  const loanCalc = useMemo(() => {
    const principal = parseThousandInput(principalText);
    const rateAnnual = Math.max(0, parseFloat(annualRate) || 0) / 100;
    const rawTenor = Math.max(1, parseInt(tenorValue, 10) || 1);
    const months = Math.min(360, tenorUnit === 'years' ? rawTenor * 12 : rawTenor);

    const schedule: InstallmentRow[] = [];
    let totalInterest = 0;
    let totalPayment = 0;

    if (method === 'flat') {
      const monthlyPrincipal = principal / months;
      const monthlyInterest = (principal * rateAnnual) / 12;
      const monthlyTotal = monthlyPrincipal + monthlyInterest;
      let remaining = principal;

      for (let m = 1; m <= months; m++) {
        remaining = Math.max(0, remaining - monthlyPrincipal);
        totalInterest += monthlyInterest;
        totalPayment += monthlyTotal;
        schedule.push({
          month: m,
          principal: monthlyPrincipal,
          interest: monthlyInterest,
          totalPayment: monthlyTotal,
          remainingBalance: remaining,
        });
      }
    } else {
      // Efektif / Anuitas (compound reducing balance)
      const r = rateAnnual / 12;
      const monthlyTotal =
        r === 0
          ? principal / months
          : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
      let remaining = principal;

      for (let m = 1; m <= months; m++) {
        const interest = remaining * r;
        const principalPart = Math.min(remaining, monthlyTotal - interest);
        remaining = Math.max(0, remaining - principalPart);
        const payment = principalPart + interest;
        totalInterest += interest;
        totalPayment += payment;
        schedule.push({
          month: m,
          principal: principalPart,
          interest,
          totalPayment: payment,
          remainingBalance: remaining,
        });
      }
    }

    return {
      months,
      firstInstallment: schedule[0]?.totalPayment ?? 0,
      totalInterest,
      totalPayment,
      schedule,
    };
  }, [principalText, annualRate, tenorValue, tenorUnit, method]);

  return (
    <div>
      <ToolHeader tool={tool} />

      <div className="mb-6">
        <SegmentedTabs
          value={activeTab}
          onChange={setActiveTab}
          options={[
            {value: 'percent', label: 'Persentase Cepat'},
            {value: 'loan', label: 'Simulasi Bunga & Pinjaman'},
          ]}
        />
      </div>

      {activeTab === 'percent' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Berapakah X% dari Y?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Persen (X%)</Label>
                  <Input
                    type="number"
                    value={p1X}
                    onChange={(e) => setP1X(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label>Nilai (Y)</Label>
                  <Input
                    type="number"
                    value={p1Y}
                    onChange={(e) => setP1Y(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Hasil</p>
                <p className="text-2xl font-bold font-mono tabular-nums accent-text mt-0.5">
                  {formatNumber(r1, 2)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>X berapa % dari Y?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Bagian (X)</Label>
                  <Input
                    type="number"
                    value={p2X}
                    onChange={(e) => setP2X(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label>Total (Y)</Label>
                  <Input
                    type="number"
                    value={p2Y}
                    onChange={(e) => setP2Y(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Persentase</p>
                <p className="text-2xl font-bold font-mono tabular-nums accent-text mt-0.5">
                  {formatNumber(r2, 2)}%
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>% Perubahan dari X ke Y</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Nilai Awal (X)</Label>
                  <Input
                    type="number"
                    value={p3X}
                    onChange={(e) => setP3X(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label>Nilai Akhir (Y)</Label>
                  <Input
                    type="number"
                    value={p3Y}
                    onChange={(e) => setP3Y(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Perubahan</p>
                <p
                  className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${
                    r3 > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : r3 < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {r3 > 0 ? '+' : ''}
                  {formatNumber(r3, 2)}%
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-5 space-y-4">
              <div>
                <Label htmlFor="loan-principal">Pokok Pinjaman (Rp)</Label>
                <Input
                  id="loan-principal"
                  inputMode="numeric"
                  value={principalText}
                  onChange={(e) => setPrincipalText(formatThousandInput(e.target.value))}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="loan-rate">Suku Bunga per Tahun (%)</Label>
                <Input
                  id="loan-rate"
                  type="number"
                  step="0.1"
                  min={0}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label htmlFor="loan-tenor">Tenor</Label>
                  <Input
                    id="loan-tenor"
                    type="number"
                    min={1}
                    value={tenorValue}
                    onChange={(e) => setTenorValue(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="loan-unit">Satuan</Label>
                  <Select
                    id="loan-unit"
                    value={tenorUnit}
                    onChange={(e) => setTenorUnit(e.target.value as 'months' | 'years')}
                  >
                    <option value="months">Bulan</option>
                    <option value="years">Tahun</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Metode Perhitungan</Label>
                <SegmentedTabs
                  value={method}
                  onChange={setMethod}
                  className="w-full"
                  options={[
                    {value: 'flat', label: 'Flat'},
                    {value: 'effective', label: 'Efektif / Anuitas'},
                  ]}
                />
              </div>
            </Card>

            <Card className="lg:col-span-2 p-5 flex flex-col justify-between space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Cicilan per Bulan</p>
                  <p className="text-2xl font-bold font-mono tabular-nums accent-text mt-1">
                    {formatRupiah(loanCalc.firstInstallment)}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5 font-mono tabular-nums">
                    Selama {loanCalc.months} bulan
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Bunga</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                    {formatRupiah(loanCalc.totalInterest)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Pembayaran Akhir</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                    {formatRupiah(loanCalc.totalPayment)}
                  </p>
                </div>
              </div>

              {/* Amortization Table */}
              <div className="overflow-x-auto max-h-80 border-t border-zinc-200 dark:border-zinc-800/80 pt-4">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                    <tr>
                      <th className="py-2 text-left font-medium">Bln</th>
                      <th className="py-2 text-right font-medium">Pokok</th>
                      <th className="py-2 text-right font-medium">Bunga</th>
                      <th className="py-2 text-right font-medium">Total Cicilan</th>
                      <th className="py-2 text-right font-medium">Sisa Pokok</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums divide-y divide-zinc-100 dark:divide-zinc-800/70">
                    {loanCalc.schedule.map((row) => (
                      <tr key={row.month} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                        <td className="py-2 text-zinc-500">{row.month}</td>
                        <td className="py-2 text-right">{formatRupiah(row.principal, false)}</td>
                        <td className="py-2 text-right text-amber-600 dark:text-amber-400">
                          {formatRupiah(row.interest, false)}
                        </td>
                        <td className="py-2 text-right font-semibold">
                          {formatRupiah(row.totalPayment, false)}
                        </td>
                        <td className="py-2 text-right text-zinc-500">
                          {formatRupiah(row.remainingBalance, false)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
