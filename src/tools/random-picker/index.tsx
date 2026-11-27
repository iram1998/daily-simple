import {useRef, useState} from 'react';
import {Coins, Dices, Shuffle} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {SegmentedTabs, Switch} from '../../components/ui/Primitives';

export default function RandomPickerTool() {
  const tool = TOOL_MAP['random-picker'];
  const [activeTab, setActiveTab] = useState<'list' | 'dice'>('list');

  // List picker
  const [listText, setListText] = useState(
    'Andi Pratama\nBudi Santoso\nCitra Lestari\nDimas Saputra\nEka Wulandari\nFajar Hidayat',
  );
  const [winnerCount, setWinnerCount] = useState('1');
  const [removeAfterPick, setRemoveAfterPick] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [displaySlot, setDisplaySlot] = useState<string>('');
  const [currentWinners, setCurrentWinners] = useState<string[]>([]);
  const [history, setHistory] = useState<string[][]>([]);
  const spinTimerRef = useRef<number | null>(null);

  // Number / Coin / Dice
  const [minNum, setMinNum] = useState('1');
  const [maxNum, setMaxNum] = useState('100');
  const [randomNum, setRandomNum] = useState<number | null>(null);
  const [coinResult, setCoinResult] = useState<'Gambar' | 'Angka' | null>(null);
  const [diceCount, setDiceCount] = useState(2);
  const [diceValues, setDiceValues] = useState<number[]>([6, 4]);

  const entries = listText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const handlePickWinners = () => {
    if (entries.length === 0) {
      toast.error('Masukkan minimal 1 pilihan dalam daftar');
      return;
    }
    const count = Math.min(entries.length, Math.max(1, parseInt(winnerCount, 10) || 1));
    setIsSpinning(true);
    setCurrentWinners([]);

    const start = Date.now();
    if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);

    spinTimerRef.current = window.setInterval(() => {
      const rand = entries[Math.floor(Math.random() * entries.length)];
      setDisplaySlot(rand);
      if (Date.now() - start >= 1500) {
        if (spinTimerRef.current) window.clearInterval(spinTimerRef.current);
        const pool = [...entries];
        const picked: string[] = [];
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          picked.push(pool[idx]);
          pool.splice(idx, 1);
        }
        setCurrentWinners(picked);
        setDisplaySlot(picked.join(', '));
        setHistory((prev) => [picked, ...prev].slice(0, 15));
        if (removeAfterPick) {
          setListText(pool.join('\n'));
        }
        setIsSpinning(false);
      }
    }, 65);
  };

  const rollNumber = () => {
    const min = parseInt(minNum, 10) || 0;
    const max = parseInt(maxNum, 10) || 100;
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    setRandomNum(Math.floor(Math.random() * (hi - lo + 1)) + lo);
  };

  const flipCoin = () => {
    setCoinResult(Math.random() < 0.5 ? 'Gambar' : 'Angka');
  };

  const rollDice = () => {
    const rolled = Array.from({length: diceCount}, () => Math.floor(Math.random() * 6) + 1);
    setDiceValues(rolled);
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {value: 'list', label: 'Pengacak Daftar & Undian'},
          {value: 'dice', label: 'Angka, Koin & Dadu'},
        ]}
      />

      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="picker-list" className="mb-0">
                Daftar Pilihan (1 item per baris)
              </Label>
              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {entries.length} peserta
              </span>
            </div>
            <Textarea
              id="picker-list"
              rows={9}
              value={listText}
              onChange={(e) => setListText(e.target.value)}
              placeholder="Ketik nama atau pilihan, pisahkan dengan baris baru..."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <Label htmlFor="winner-count">Jumlah Pemenang</Label>
                <Input
                  id="winner-count"
                  type="number"
                  min={1}
                  max={Math.max(1, entries.length)}
                  value={winnerCount}
                  onChange={(e) => setWinnerCount(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 sm:mt-5">
                <span className="text-xs text-zinc-700 dark:text-zinc-300">
                  Hapus pemenang terpilih
                </span>
                <Switch
                  checked={removeAfterPick}
                  onCheckedChange={setRemoveAfterPick}
                  label="Hapus pemenang setelah terpilih"
                />
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSpinning || entries.length === 0}
              onClick={handlePickWinners}
            >
              <Shuffle className="w-4 h-4" />
              <span>{isSpinning ? 'Mengacak...' : currentWinners.length > 0 ? 'Acak Ulang' : 'Mulai Acak'}</span>
            </Button>
          </Card>

          <Card className="lg:col-span-6 p-5 flex flex-col justify-between space-y-5">
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-6 text-center min-h-[160px] flex flex-col items-center justify-center">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isSpinning ? 'Sedang mengundi...' : currentWinners.length > 0 ? 'Pemenang Terpilih' : 'Siap Mengundi'}
              </p>
              {isSpinning ? (
                <p className="text-2xl font-bold text-zinc-800 dark:text-zinc-200 mt-2 animate-pulse">
                  {displaySlot}
                </p>
              ) : currentWinners.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {currentWinners.map((w, i) => (
                    <p key={`${w}-${i}`} className="text-2xl font-bold accent-text">
                      {w}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-400 mt-2">
                  Klik tombol &ldquo;Mulai Acak&rdquo; untuk memilih secara adil.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Riwayat Pengacakan ({history.length})
                </h3>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-xs text-zinc-400 hover:text-rose-500"
                  >
                    Bersihkan
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <p className="text-xs text-zinc-500">Belum ada riwayat undian pada sesi ini.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {history.map((round, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0"
                    >
                      <span className="font-mono text-zinc-400">#{history.length - idx}</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 text-right">
                        {round.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Random Number */}
          <Card className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Generator Angka Acak
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Min</Label>
                  <Input type="number" value={minNum} onChange={(e) => setMinNum(e.target.value)} className="font-mono tabular-nums" />
                </div>
                <div>
                  <Label>Max</Label>
                  <Input type="number" value={maxNum} onChange={(e) => setMaxNum(e.target.value)} className="font-mono tabular-nums" />
                </div>
              </div>
            </div>
            <div className="py-5 text-center">
              <p className="text-4xl font-bold font-mono tabular-nums accent-text">
                {randomNum ?? '—'}
              </p>
            </div>
            <Button variant="primary" onClick={rollNumber} className="w-full">
              <Shuffle className="w-4 h-4" />
              <span>Acak Angka</span>
            </Button>
          </Card>

          {/* Coin Flip */}
          <Card className="p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Lempar Koin
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                50:50 Gambar atau Angka
              </p>
            </div>
            <div className="py-6 text-center">
              <div className="w-24 h-24 rounded-full border-2 border-zinc-300 dark:border-zinc-700 mx-auto flex items-center justify-center text-lg font-bold text-zinc-900 dark:text-zinc-100">
                {coinResult ?? '?'}
              </div>
            </div>
            <Button variant="primary" onClick={flipCoin} className="w-full">
              <Coins className="w-4 h-4" />
              <span>Lempar Koin</span>
            </Button>
          </Card>

          {/* Roll Dice */}
          <Card className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Lempar Dadu</h2>
              <div className="flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setDiceCount(n);
                      setDiceValues(Array.from({length: n}, () => Math.floor(Math.random() * 6) + 1));
                    }}
                    className={`w-7 h-7 rounded-md text-xs font-mono font-semibold ${
                      diceCount === n
                        ? 'accent-bg text-white'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-5 flex flex-wrap items-center justify-center gap-3">
              {diceValues.map((v, i) => (
                <div
                  key={i}
                  className="w-14 h-14 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                >
                  {v}
                </div>
              ))}
            </div>
            <p className="text-center text-xs font-mono tabular-nums text-zinc-500">
              Total: {diceValues.reduce((a, b) => a + b, 0)}
            </p>
            <Button variant="primary" onClick={rollDice} className="w-full">
              <Dices className="w-4 h-4" />
              <span>Lempar Dadu</span>
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
