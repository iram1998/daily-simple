import {useMemo, useState} from 'react';
import {
  addDays,
  differenceInCalendarDays,
  format,
  intervalToDuration,
  parseISO,
  subDays,
} from 'date-fns';
import {formatInTimeZone, fromZonedTime} from 'date-fns-tz';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card, CardContent, CardHeader, CardTitle} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';
import {getLocalDateString} from '../../lib/utils';

const TIMEZONES = [
  {id: 'Asia/Jakarta', label: 'WIB — Jakarta (UTC+7)'},
  {id: 'Asia/Makassar', label: 'WITA — Makassar / Bali (UTC+8)'},
  {id: 'Asia/Jayapura', label: 'WIT — Jayapura (UTC+9)'},
  {id: 'UTC', label: 'UTC — Universal Time (UTC+0)'},
  {id: 'Asia/Singapore', label: 'SGT — Singapura (UTC+8)'},
  {id: 'Asia/Tokyo', label: 'JST — Tokyo (UTC+9)'},
  {id: 'America/New_York', label: 'EST/EDT — New York'},
  {id: 'America/Los_Angeles', label: 'PST/PDT — Los Angeles'},
];

export default function TimezoneDateTool() {
  const tool = TOOL_MAP['timezone-date'];
  const [activeTab, setActiveTab] = useState<'timezone' | 'datecalc'>('timezone');

  // Timezone state
  const [dateTimeLocal, setDateTimeLocal] = useState(() => {
    const now = new Date();
    return `${getLocalDateString(now)}T${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
  });
  const [fromTz, setFromTz] = useState('Asia/Jakarta');
  const [toTz, setToTz] = useState('Asia/Tokyo');

  // Date calculator state
  const [startDate, setStartDate] = useState('2000-01-01');
  const [endDate, setEndDate] = useState(() => getLocalDateString());

  const [baseDate, setBaseDate] = useState(() => getLocalDateString());
  const [offsetOp, setOffsetOp] = useState<'add' | 'sub'>('add');
  const [offsetDays, setOffsetDays] = useState('30');

  const tzConversion = useMemo(() => {
    try {
      const utcDate = fromZonedTime(dateTimeLocal, fromTz);
      const formattedTarget = formatInTimeZone(utcDate, toTz, 'dd MMM yyyy, HH:mm:ss (XXX)');
      const allZones = TIMEZONES.map((z) => ({
        ...z,
        time: formatInTimeZone(utcDate, z.id, 'HH:mm'),
        date: formatInTimeZone(utcDate, z.id, 'dd MMM yyyy'),
      }));
      return {formattedTarget, allZones, valid: true};
    } catch {
      return {formattedTarget: 'Format tanggal tidak valid', allZones: [], valid: false};
    }
  }, [dateTimeLocal, fromTz, toTz]);

  const durationCalc = useMemo(() => {
    try {
      const d1 = parseISO(startDate);
      const d2 = parseISO(endDate);
      const [earlier, later] = d1 <= d2 ? [d1, d2] : [d2, d1];
      const dur = intervalToDuration({start: earlier, end: later});
      const totalDays = Math.abs(differenceInCalendarDays(d2, d1));
      const totalWeeks = Math.floor(totalDays / 7);
      return {
        years: dur.years ?? 0,
        months: dur.months ?? 0,
        days: dur.days ?? 0,
        totalDays,
        totalWeeks,
      };
    } catch {
      return {years: 0, months: 0, days: 0, totalDays: 0, totalWeeks: 0};
    }
  }, [startDate, endDate]);

  const targetDateCalc = useMemo(() => {
    try {
      const d = parseISO(baseDate);
      const n = Math.max(0, parseInt(offsetDays, 10) || 0);
      const result = offsetOp === 'add' ? addDays(d, n) : subDays(d, n);
      return {
        formatted: new Intl.DateTimeFormat('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(result),
        iso: format(result, 'yyyy-MM-dd'),
      };
    } catch {
      return {formatted: 'Tanggal tidak valid', iso: ''};
    }
  }, [baseDate, offsetOp, offsetDays]);

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {value: 'timezone', label: 'Konverter Zona Waktu'},
          {value: 'datecalc', label: 'Kalkulator Tanggal & Usia'},
        ]}
      />

      {activeTab === 'timezone' ? (
        <div className="space-y-5">
          <Card className="p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="tz-dt">Tanggal & Waktu</Label>
                <Input
                  id="tz-dt"
                  type="datetime-local"
                  value={dateTimeLocal}
                  onChange={(e) => setDateTimeLocal(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="tz-from">Zona Asal</Label>
                <Select id="tz-from" value={fromTz} onChange={(e) => setFromTz(e.target.value)}>
                  {TIMEZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="tz-to">Zona Tujuan</Label>
                <Select id="tz-to" value={toTz} onChange={(e) => setToTz(e.target.value)}>
                  {TIMEZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Hasil Konversi</p>
                <p className="text-2xl font-bold font-mono tabular-nums accent-text mt-1">
                  {tzConversion.formattedTarget}
                </p>
              </div>
              <CopyButton text={tzConversion.formattedTarget} label="Salin Waktu" variant="primary" />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Perbandingan Seluruh Zona Waktu
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {tzConversion.allZones.map((z) => (
                <div
                  key={z.id}
                  className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-3.5"
                >
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                    {z.label.split('—')[0].trim()}
                  </p>
                  <p className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                    {z.time}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                    {z.date}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Hitung Durasi / Usia Antar 2 Tanggal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="dc-start">Tanggal Awal / Lahir</Label>
                  <Input
                    id="dc-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="dc-end">Tanggal Akhir</Label>
                  <Input
                    id="dc-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Selisih Waktu</p>
                <p className="text-2xl font-bold font-mono tabular-nums accent-text">
                  {durationCalc.years} Thn {durationCalc.months} Bln {durationCalc.days} Hari
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  Total: {durationCalc.totalDays.toLocaleString('id-ID')} hari ({durationCalc.totalWeeks.toLocaleString('id-ID')} minggu)
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tambah / Kurangi N Hari (Jatuh Tempo)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="dc-base">Tanggal Mulai</Label>
                <Input
                  id="dc-base"
                  type="date"
                  value={baseDate}
                  onChange={(e) => setBaseDate(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Operasi</Label>
                  <SegmentedTabs
                    value={offsetOp}
                    onChange={setOffsetOp}
                    className="w-full"
                    options={[
                      {value: 'add', label: '+ Tambah'},
                      {value: 'sub', label: '- Kurang'},
                    ]}
                  />
                </div>
                <div>
                  <Label htmlFor="dc-days">Jumlah Hari</Label>
                  <Input
                    id="dc-days"
                    type="number"
                    min={0}
                    value={offsetDays}
                    onChange={(e) => setOffsetDays(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Tanggal Target</p>
                  <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {targetDateCalc.formatted}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-zinc-500">{targetDateCalc.iso}</p>
                </div>
                <CopyButton text={targetDateCalc.formatted} label="Salin" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
