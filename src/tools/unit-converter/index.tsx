import {useMemo, useState} from 'react';
import {ArrowLeftRight} from 'lucide-react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';

type UnitCategory = 'weight' | 'length' | 'volume' | 'area' | 'temperature' | 'data';

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

const linear = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (v: number) => v / factor,
});

const UNITS: Record<UnitCategory, UnitDef[]> = {
  weight: [
    {id: 'mg', label: 'Miligram', symbol: 'mg', ...linear(0.000001)},
    {id: 'g', label: 'Gram', symbol: 'g', ...linear(0.001)},
    {id: 'ons', label: 'Ons (100g)', symbol: 'ons', ...linear(0.1)},
    {id: 'kg', label: 'Kilogram', symbol: 'kg', ...linear(1)},
    {id: 'ton', label: 'Ton Metrik', symbol: 't', ...linear(1000)},
    {id: 'lb', label: 'Pound', symbol: 'lb', ...linear(0.45359237)},
    {id: 'oz', label: 'Ounce', symbol: 'oz', ...linear(0.02834952)},
  ],
  length: [
    {id: 'mm', label: 'Milimeter', symbol: 'mm', ...linear(0.001)},
    {id: 'cm', label: 'Sentimeter', symbol: 'cm', ...linear(0.01)},
    {id: 'm', label: 'Meter', symbol: 'm', ...linear(1)},
    {id: 'km', label: 'Kilometer', symbol: 'km', ...linear(1000)},
    {id: 'in', label: 'Inci', symbol: 'in', ...linear(0.0254)},
    {id: 'ft', label: 'Kaki (Feet)', symbol: 'ft', ...linear(0.3048)},
    {id: 'mi', label: 'Mil', symbol: 'mi', ...linear(1609.344)},
  ],
  volume: [
    {id: 'ml', label: 'Mililiter', symbol: 'ml', ...linear(0.001)},
    {id: 'l', label: 'Liter', symbol: 'L', ...linear(1)},
    {id: 'm3', label: 'Meter Kubik', symbol: 'm³', ...linear(1000)},
    {id: 'tsp', label: 'Sendok Teh', symbol: 'sdt', ...linear(0.00492892)},
    {id: 'tbsp', label: 'Sendok Makan', symbol: 'sdm', ...linear(0.0147868)},
    {id: 'cup', label: 'Cup (US)', symbol: 'cup', ...linear(0.236588)},
    {id: 'gal', label: 'Galon (US)', symbol: 'gal', ...linear(3.78541)},
  ],
  area: [
    {id: 'cm2', label: 'Sentimeter Persegi', symbol: 'cm²', ...linear(0.0001)},
    {id: 'm2', label: 'Meter Persegi', symbol: 'm²', ...linear(1)},
    {id: 'are', label: 'Are', symbol: 'a', ...linear(100)},
    {id: 'ha', label: 'Hektar', symbol: 'ha', ...linear(10000)},
    {id: 'km2', label: 'Kilometer Persegi', symbol: 'km²', ...linear(1000000)},
    {id: 'ft2', label: 'Kaki Persegi', symbol: 'ft²', ...linear(0.092903)},
  ],
  temperature: [
    {
      id: 'c',
      label: 'Celsius',
      symbol: '°C',
      toBase: (v) => v,
      fromBase: (v) => v,
    },
    {
      id: 'f',
      label: 'Fahrenheit',
      symbol: '°F',
      toBase: (v) => ((v - 32) * 5) / 9,
      fromBase: (v) => (v * 9) / 5 + 32,
    },
    {
      id: 'k',
      label: 'Kelvin',
      symbol: 'K',
      toBase: (v) => v - 273.15,
      fromBase: (v) => v + 273.15,
    },
    {
      id: 'r',
      label: 'Reamur',
      symbol: '°Ré',
      toBase: (v) => (v * 5) / 4,
      fromBase: (v) => (v * 4) / 5,
    },
  ],
  data: [
    {id: 'b', label: 'Byte', symbol: 'B', ...linear(1)},
    {id: 'kb', label: 'Kilobyte', symbol: 'KB', ...linear(1024)},
    {id: 'mb', label: 'Megabyte', symbol: 'MB', ...linear(1024 ** 2)},
    {id: 'gb', label: 'Gigabyte', symbol: 'GB', ...linear(1024 ** 3)},
    {id: 'tb', label: 'Terabyte', symbol: 'TB', ...linear(1024 ** 4)},
    {id: 'mbps', label: 'Megabit', symbol: 'Mb', ...linear((1024 ** 2) / 8)},
  ],
};

function formatSmartValue(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val) >= 1000000 || (Math.abs(val) > 0 && Math.abs(val) < 0.0001)) {
    return val.toExponential(4);
  }
  return parseFloat(val.toFixed(6)).toLocaleString('id-ID', {maximumFractionDigits: 6});
}

export default function UnitConverterTool() {
  const tool = TOOL_MAP['unit-converter'];
  const [category, setCategory] = useState<UnitCategory>('weight');
  const [inputValue, setInputValue] = useState('1');
  const [fromUnit, setFromUnit] = useState('kg');
  const [toUnit, setToUnit] = useState('g');

  const unitList = UNITS[category];

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const list = UNITS[next];
    setFromUnit(list[0].id);
    setToUnit(list[1]?.id || list[0].id);
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const {mainResult, allResults, targetDef} = useMemo(() => {
    const num = parseFloat(inputValue);
    const fromDef = unitList.find((u) => u.id === fromUnit) || unitList[0];
    const toDef = unitList.find((u) => u.id === toUnit) || unitList[0];

    if (Number.isNaN(num)) {
      return {
        mainResult: 0,
        targetDef: toDef,
        allResults: unitList.map((u) => ({unit: u, value: 0})),
      };
    }

    const base = fromDef.toBase(num);
    return {
      mainResult: toDef.fromBase(base),
      targetDef: toDef,
      allResults: unitList.map((u) => ({
        unit: u,
        value: u.fromBase(base),
      })),
    };
  }, [inputValue, fromUnit, toUnit, unitList]);

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={category}
        onChange={handleCategoryChange}
        options={[
          {value: 'weight', label: 'Berat'},
          {value: 'length', label: 'Panjang'},
          {value: 'volume', label: 'Volume'},
          {value: 'area', label: 'Luas'},
          {value: 'temperature', label: 'Suhu'},
          {value: 'data', label: 'Data Digital'},
        ]}
      />

      <Card className="p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
          <div className="md:col-span-3">
            <Label htmlFor="unit-input">Nilai</Label>
            <Input
              id="unit-input"
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="font-mono tabular-nums text-base"
            />
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="unit-from">Dari Satuan</Label>
            <Select id="unit-from" value={fromUnit} onChange={(e) => setFromUnit(e.target.value)}>
              {unitList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-2 flex justify-center">
            <Button variant="outline" size="md" onClick={handleSwap} className="w-full">
              <ArrowLeftRight className="w-4 h-4" />
              <span>Tukar</span>
            </Button>
          </div>
          <div className="md:col-span-3">
            <Label htmlFor="unit-to">Ke Satuan</Label>
            <Select id="unit-to" value={toUnit} onChange={(e) => setToUnit(e.target.value)}>
              {unitList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Hasil Konversi Utama</p>
            <p className="text-3xl font-bold font-mono tabular-nums accent-text mt-1">
              {formatSmartValue(mainResult)} <span className="text-lg font-medium">{targetDef.symbol}</span>
            </p>
          </div>
          <CopyButton
            text={`${formatSmartValue(mainResult)} ${targetDef.symbol}`}
            label="Salin Hasil"
            variant="primary"
          />
        </div>
      </Card>

      {/* Simultaneous conversion list */}
      <Card className="p-5">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
          Konversi Simultan Seluruh Satuan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {allResults.map(({unit, value}) => (
            <div
              key={unit.id}
              className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5"
            >
              <div>
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{unit.label}</p>
                <p className="text-[11px] text-zinc-400">{unit.symbol}</p>
              </div>
              <p className="text-sm font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                {formatSmartValue(value)}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
