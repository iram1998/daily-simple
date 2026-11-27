import {useCallback, useEffect, useMemo, useState} from 'react';
import {RefreshCw, ShieldCheck} from 'lucide-react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Label} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs, Switch} from '../../components/ui/Primitives';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const NUMS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const SIMILAR_REGEX = /[0Ol1I]/g;

function secureRandomIndex(max: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let val = 0;
  do {
    window.crypto.getRandomValues(arr);
    val = arr[0];
  } while (val >= limit);
  return val % max;
}

export default function PasswordGeneratorTool() {
  const tool = TOOL_MAP['password-generator'];
  const [mode, setMode] = useState<'password' | 'pin'>('password');
  const [length, setLength] = useState(16);
  const [pinLength, setPinLength] = useState(6);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNums, setUseNums] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [excludeSimilar, setExcludeSimilar] = useState(false);
  const [generated, setGenerated] = useState('');

  const charset = useMemo(() => {
    if (mode === 'pin') return NUMS;
    let pool = '';
    if (useUpper) pool += UPPER;
    if (useLower) pool += LOWER;
    if (useNums) pool += NUMS;
    if (useSymbols) pool += SYMBOLS;
    if (!pool) pool = LOWER + NUMS;
    if (excludeSimilar) {
      pool = pool.replace(SIMILAR_REGEX, '');
    }
    return pool || LOWER;
  }, [mode, useUpper, useLower, useNums, useSymbols, excludeSimilar]);

  const generate = useCallback(() => {
    const len = mode === 'pin' ? pinLength : length;
    let result = '';
    for (let i = 0; i < len; i++) {
      result += charset[secureRandomIndex(charset.length)];
    }
    setGenerated(result);
  }, [mode, pinLength, length, charset]);

  useEffect(() => {
    generate();
  }, [generate]);

  const entropy = useMemo(() => {
    const len = mode === 'pin' ? pinLength : length;
    const bits = len * Math.log2(Math.max(1, charset.length));
    let label = 'Lemah';
    let colorClass = 'text-rose-500';
    let barClass = 'bg-rose-500';
    let pct = 25;

    if (bits >= 80) {
      label = 'Sangat Kuat';
      colorClass = 'text-emerald-500';
      barClass = 'bg-emerald-500';
      pct = 100;
    } else if (bits >= 60) {
      label = 'Kuat';
      colorClass = 'text-indigo-500';
      barClass = 'bg-indigo-500';
      pct = 75;
    } else if (bits >= 40) {
      label = 'Cukup';
      colorClass = 'text-amber-500';
      barClass = 'bg-amber-500';
      pct = 50;
    }

    return {bits: Math.round(bits), label, colorClass, barClass, pct};
  }, [mode, pinLength, length, charset.length]);

  return (
    <div className="space-y-5 max-w-3xl">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={mode}
        onChange={setMode}
        options={[
          {value: 'password', label: 'Password Kriptografis'},
          {value: 'pin', label: 'PIN Numerik'},
        ]}
      />

      {/* Result Output Card */}
      <Card className="p-5 space-y-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-3">
          <p className="font-mono text-lg sm:text-xl font-semibold tracking-wider text-zinc-900 dark:text-zinc-100 break-all select-all">
            {generated}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="icon" onClick={generate} aria-label="Buat ulang">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <CopyButton text={generated} label="Salin" variant="primary" size="md" />
          </div>
        </div>

        {/* Entropy meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Kekuatan Entropi</span>
            </span>
            <span className={`font-semibold font-mono tabular-nums ${entropy.colorClass}`}>
              {entropy.label} ({entropy.bits} bit)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${entropy.barClass}`}
              style={{width: `${entropy.pct}%`}}
            />
          </div>
        </div>
      </Card>

      {/* Options */}
      <Card className="p-5 space-y-5">
        {mode === 'password' ? (
          <>
            <div>
              <div className="flex justify-between mb-2">
                <Label className="mb-0">Panjang Karakter</Label>
                <span className="text-sm font-bold font-mono tabular-nums accent-text">
                  {length} karakter
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={64}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
              {[
                {label: 'Huruf Besar (A-Z)', checked: useUpper, onChange: setUseUpper},
                {label: 'Huruf Kecil (a-z)', checked: useLower, onChange: setUseLower},
                {label: 'Angka (0-9)', checked: useNums, onChange: setUseNums},
                {label: 'Simbol (!@#$%...)', checked: useSymbols, onChange: setUseSymbols},
                {
                  label: 'Hindari Karakter Mirip (0, O, l, 1, I)',
                  checked: excludeSimilar,
                  onChange: setExcludeSimilar,
                },
              ].map((opt) => (
                <div
                  key={opt.label}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-3"
                >
                  <span className="text-sm text-zinc-800 dark:text-zinc-200">{opt.label}</span>
                  <Switch checked={opt.checked} onCheckedChange={opt.onChange} label={opt.label} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div>
            <div className="flex justify-between mb-2">
              <Label className="mb-0">Panjang PIN</Label>
              <span className="text-sm font-bold font-mono tabular-nums accent-text">
                {pinLength} digit
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={12}
              value={pinLength}
              onChange={(e) => setPinLength(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex gap-2 mt-3">
              {[4, 6, 8].map((preset) => (
                <Button
                  key={preset}
                  variant={pinLength === preset ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setPinLength(preset)}
                >
                  {preset} Digit
                </Button>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
