import {useMemo, useState} from 'react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label} from '../../components/ui/FormControls';
import {CopyButton} from '../../components/ui/Primitives';

interface RGB {
  r: number;
  g: number;
  b: number;
}

const TAILWIND_PALETTE: Array<{name: string; hex: string}> = [
  {name: 'zinc-950', hex: '#09090b'},
  {name: 'zinc-800', hex: '#27272a'},
  {name: 'zinc-500', hex: '#71717a'},
  {name: 'zinc-200', hex: '#e4e4e7'},
  {name: 'slate-900', hex: '#0f172a'},
  {name: 'slate-600', hex: '#475569'},
  {name: 'red-500', hex: '#ef4444'},
  {name: 'rose-500', hex: '#f43f5e'},
  {name: 'rose-600', hex: '#e11d48'},
  {name: 'orange-500', hex: '#f97316'},
  {name: 'amber-500', hex: '#f59e0b'},
  {name: 'yellow-400', hex: '#facc15'},
  {name: 'lime-500', hex: '#84cc16'},
  {name: 'emerald-500', hex: '#10b981'},
  {name: 'emerald-600', hex: '#059669'},
  {name: 'teal-500', hex: '#14b8a6'},
  {name: 'cyan-500', hex: '#06b6d4'},
  {name: 'sky-500', hex: '#0ea5e9'},
  {name: 'blue-500', hex: '#3b82f6'},
  {name: 'blue-600', hex: '#2563eb'},
  {name: 'indigo-500', hex: '#6366f1'},
  {name: 'indigo-600', hex: '#4f46e5'},
  {name: 'violet-500', hex: '#8b5cf6'},
  {name: 'purple-500', hex: '#a855f7'},
  {name: 'fuchsia-500', hex: '#d946ef'},
  {name: 'pink-500', hex: '#ec4899'},
];

function hexToRgb(hex: string): RGB | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHsl({r, g, b}: RGB): {h: number; s: number; l: number} {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return {h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100)};
}

function relativeLuminance({r, g, b}: RGB): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(c1: RGB, c2: RGB): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export default function ColorPickerTool() {
  const tool = TOOL_MAP['color-picker'];
  const [hex, setHex] = useState('#6366f1');
  const [hexInput, setHexInput] = useState('#6366f1');

  const rgb = useMemo(() => hexToRgb(hex) || {r: 99, g: 102, b: 241}, [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb), [rgb]);

  const rgbString = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const hslString = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  const ratioWhite = useMemo(() => contrastRatio(rgb, {r: 255, g: 255, b: 255}), [rgb]);
  const ratioDark = useMemo(() => contrastRatio(rgb, {r: 9, g: 9, b: 11}), [rgb]);

  const nearestTailwind = useMemo(() => {
    let best = TAILWIND_PALETTE[0];
    let bestDist = Infinity;
    TAILWIND_PALETTE.forEach((item) => {
      const target = hexToRgb(item.hex);
      if (!target) return;
      const dist =
        Math.pow(rgb.r - target.r, 2) +
        Math.pow(rgb.g - target.g, 2) +
        Math.pow(rgb.b - target.b, 2);
      if (dist < bestDist) {
        bestDist = dist;
        best = item;
      }
    });
    return best;
  }, [rgb]);

  const handleHexTextChange = (val: string) => {
    setHexInput(val);
    const parsed = hexToRgb(val);
    if (parsed) {
      const normalized =
        '#' +
        [parsed.r, parsed.g, parsed.b]
          .map((n) => n.toString(16).padStart(2, '0'))
          .join('');
      setHex(normalized);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Picker & Preview */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div
            className="h-40 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center p-4 text-center"
            style={{backgroundColor: hex}}
          >
            <p
              className="text-lg font-bold font-mono"
              style={{color: ratioWhite >= ratioDark ? '#ffffff' : '#09090b'}}
            >
              {hex.toUpperCase()}
            </p>
            <p
              className="text-xs mt-1"
              style={{color: ratioWhite >= ratioDark ? '#ffffffcc' : '#09090bcc'}}
            >
              Terdekat: bg-{nearestTailwind.name}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="color"
              value={hex}
              onChange={(e) => {
                setHex(e.target.value);
                setHexInput(e.target.value);
              }}
              aria-label="Pilih warna"
              className="h-11 w-16 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent cursor-pointer shrink-0"
            />
            <div className="flex-1">
              <Label htmlFor="hex-str" className="mb-1">
                Input HEX
              </Label>
              <Input
                id="hex-str"
                value={hexInput}
                onChange={(e) => handleHexTextChange(e.target.value)}
                placeholder="#6366f1"
                className="font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1.5 pt-2">
            {['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#0ea5e9', '#18181b'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setHex(preset);
                  setHexInput(preset);
                }}
                aria-label={`Pilih warna ${preset}`}
                className="h-8 rounded-lg border border-black/10 dark:border-white/10"
                style={{backgroundColor: preset}}
              />
            ))}
          </div>
        </Card>

        {/* Formats & WCAG Contrast */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Format Warna & Tailwind
            </h2>
            {[
              {label: 'HEX', value: hex.toUpperCase()},
              {label: 'RGB', value: rgbString},
              {label: 'HSL', value: hslString},
              {label: 'Tailwind Terdekat', value: `bg-${nearestTailwind.name} / text-${nearestTailwind.name}`},
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 py-2 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0"
              >
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{row.label}</p>
                  <p className="text-sm font-mono font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {row.value}
                  </p>
                </div>
                <CopyButton text={row.value} label="Salin" size="sm" />
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Audit Kontras WCAG 2.1
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {label: 'Teks Putih (#FFFFFF)', ratio: ratioWhite, textCol: '#ffffff'},
                {label: 'Teks Gelap (#09090B)', ratio: ratioDark, textCol: '#09090b'},
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                >
                  <div
                    className="px-4 py-3 text-sm font-semibold"
                    style={{backgroundColor: hex, color: item.textCol}}
                  >
                    Contoh Teks Aa
                  </div>
                  <div className="p-3 bg-white dark:bg-zinc-900 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">{item.label}</span>
                      <span className="font-mono font-bold tabular-nums">
                        {item.ratio.toFixed(2)}:1
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className={item.ratio >= 4.5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                        AA Normal: {item.ratio >= 4.5 ? 'PASS' : 'FAIL'}
                      </span>
                      <span className={item.ratio >= 7 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}>
                        AAA: {item.ratio >= 7 ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
