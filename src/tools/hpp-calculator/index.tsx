import {useMemo, useState} from 'react';
import {BookmarkCheck, Plus, Save, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';
import {formatRupiah} from '../../lib/utils';

interface HppIngredient {
  name: string;
  packPrice: number;
  packQty: number;
  usedQty: number;
  unit: string;
}

interface HppRecipePayload {
  productName: string;
  ingredients: HppIngredient[];
  packagingCost: number;
  operationalCost: number;
  targetMarginPercent: number;
  platformFeePercent: number;
  taxPercent: number;
}

const COMMISSION_PRESETS = [0, 15, 20, 25, 30];

export default function HppCalculatorTool() {
  const tool = TOOL_MAP['hpp-calculator'];
  const {records, addRecord, deleteRecord} = useToolStorage<HppRecipePayload>(
    'hpp-calculator',
    'recipe',
  );

  const [productName, setProductName] = useState('Kopi Susu Gula Aren 250ml');
  const [pricingMode, setPricingMode] = useState<'margin' | 'markup'>('margin');
  const [ingredients, setIngredients] = useState<HppIngredient[]>([
    {name: 'Espresso Shot', packPrice: 120000, packQty: 1000, usedQty: 30, unit: 'ml'},
    {name: 'Susu UHT', packPrice: 20000, packQty: 1000, usedQty: 120, unit: 'ml'},
    {name: 'Sirup Gula Aren', packPrice: 45000, packQty: 1000, usedQty: 25, unit: 'ml'},
  ]);
  const [packagingCost, setPackagingCost] = useState('1500');
  const [operationalCost, setOperationalCost] = useState('500');
  const [targetMargin, setTargetMargin] = useState('40');
  const [platformFee, setPlatformFee] = useState('20');
  const [taxPercent, setTaxPercent] = useState('0');

  const calc = useMemo(() => {
    const ingredientsCost = ingredients.reduce((sum, ing) => {
      if (ing.packQty <= 0) return sum;
      return sum + (ing.packPrice / ing.packQty) * ing.usedQty;
    }, 0);

    const pack = Math.max(0, parseFloat(packagingCost) || 0);
    const ops = Math.max(0, parseFloat(operationalCost) || 0);
    const totalHpp = ingredientsCost + pack + ops;

    const targetPct = Math.max(0, parseFloat(targetMargin) || 0);
    const feePct = Math.min(95, Math.max(0, parseFloat(platformFee) || 0));
    const taxPct = Math.max(0, parseFloat(taxPercent) || 0);

    const netSellPrice =
      pricingMode === 'margin'
        ? targetPct >= 99
          ? totalHpp * 100
          : totalHpp / (1 - targetPct / 100)
        : totalHpp * (1 + targetPct / 100);

    const profitNominal = netSellPrice - totalHpp;
    const actualMarginPct = netSellPrice > 0 ? (profitNominal / netSellPrice) * 100 : 0;
    const offlineWithTax = netSellPrice * (1 + taxPct / 100);
    const onlineBeforeTax = feePct > 0 ? netSellPrice / (1 - feePct / 100) : netSellPrice;
    const onlineWithTax = onlineBeforeTax * (1 + taxPct / 100);

    return {
      ingredientsCost,
      pack,
      ops,
      totalHpp,
      netSellPrice,
      profitNominal,
      actualMarginPct,
      offlineWithTax,
      onlineWithTax,
    };
  }, [ingredients, packagingCost, operationalCost, targetMargin, platformFee, taxPercent, pricingMode]);

  const summaryText = useMemo(() => {
    return [
      `Kalkulasi HPP: ${productName}`,
      `Total Bahan: ${formatRupiah(calc.ingredientsCost)}`,
      `Kemasan + Operasional: ${formatRupiah(calc.pack + calc.ops)}`,
      `Total HPP / Porsi: ${formatRupiah(calc.totalHpp)}`,
      `Profit Bersih (${calc.actualMarginPct.toFixed(1)}%): ${formatRupiah(calc.profitNominal)}`,
      `Rekomendasi Harga Offline: ${formatRupiah(calc.offlineWithTax)}`,
      `Rekomendasi Harga Online (Komisi ${platformFee}%): ${formatRupiah(calc.onlineWithTax)}`,
    ].join('\n');
  }, [productName, calc, platformFee]);

  const handleSave = async () => {
    if (!productName.trim()) {
      toast.error('Masukkan nama produk terlebih dahulu');
      return;
    }
    await addRecord({
      productName: productName.trim(),
      ingredients,
      packagingCost: parseFloat(packagingCost) || 0,
      operationalCost: parseFloat(operationalCost) || 0,
      targetMarginPercent: parseFloat(targetMargin) || 0,
      platformFeePercent: parseFloat(platformFee) || 0,
      taxPercent: parseFloat(taxPercent) || 0,
    });
    toast.success(`Resep HPP "${productName}" disimpan`);
  };

  const handleLoad = (p: HppRecipePayload) => {
    setProductName(p.productName);
    setIngredients(p.ingredients);
    setPackagingCost(String(p.packagingCost));
    setOperationalCost(String(p.operationalCost));
    setTargetMargin(String(p.targetMarginPercent));
    setPlatformFee(String(p.platformFeePercent));
    setTaxPercent(String(p.taxPercent ?? 0));
    toast.success(`Resep "${p.productName}" dimuat`);
  };

  return (
    <div className="space-y-5">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleSave} className="min-h-[40px]">
            <Save className="w-4 h-4" />
            <span>Simpan Resep</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-5 space-y-4">
            <div>
              <Label>Nama Produk / Menu</Label>
              <Input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Contoh: Kopi Susu Gula Aren 250ml"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Bahan Baku per Porsi
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setIngredients((prev) => [
                    ...prev,
                    {name: '', packPrice: 0, packQty: 1000, usedQty: 10, unit: 'g'},
                  ])
                }
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Bahan</span>
              </Button>
            </div>

            <div className="space-y-3">
              {ingredients.map((ing, idx) => {
                const cost = ing.packQty > 0 ? (ing.packPrice / ing.packQty) * ing.usedQty : 0;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        value={ing.name}
                        onChange={(e) =>
                          setIngredients((prev) =>
                            prev.map((x, i) => (i === idx ? {...x, name: e.target.value} : x)),
                          )
                        }
                        placeholder="Nama bahan baku"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Hapus bahan"
                        className="text-zinc-400 hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <Label className="text-[11px]">Harga Beli (Rp)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={ing.packPrice}
                          onChange={(e) =>
                            setIngredients((prev) =>
                              prev.map((x, i) =>
                                i === idx ? {...x, packPrice: parseFloat(e.target.value) || 0} : x,
                              ),
                            )
                          }
                          className="font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Isi Kemasan</Label>
                        <Input
                          type="number"
                          min={0.01}
                          value={ing.packQty}
                          onChange={(e) =>
                            setIngredients((prev) =>
                              prev.map((x, i) =>
                                i === idx ? {...x, packQty: parseFloat(e.target.value) || 0} : x,
                              ),
                            )
                          }
                          className="font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Takaran Pakai</Label>
                        <Input
                          type="number"
                          min={0}
                          value={ing.usedQty}
                          onChange={(e) =>
                            setIngredients((prev) =>
                              prev.map((x, i) =>
                                i === idx ? {...x, usedQty: parseFloat(e.target.value) || 0} : x,
                              ),
                            )
                          }
                          className="font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Satuan</Label>
                        <Select
                          value={ing.unit}
                          onChange={(e) =>
                            setIngredients((prev) =>
                              prev.map((x, i) => (i === idx ? {...x, unit: e.target.value} : x)),
                            )
                          }
                        >
                          {['g', 'ml', 'pcs', 'kg', 'L'].map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                    <p className="text-right text-xs font-mono tabular-nums text-zinc-500">
                      Biaya porsi: <strong className="text-zinc-900 dark:text-zinc-100">{formatRupiah(cost)}</strong>
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Biaya Tambahan, Margin & Komisi Platform
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Biaya Kemasan / Cup (Rp)</Label>
                <Input
                  type="number"
                  min={0}
                  value={packagingCost}
                  onChange={(e) => setPackagingCost(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label>Biaya Operasional / Porsi (Rp)</Label>
                <Input
                  type="number"
                  min={0}
                  value={operationalCost}
                  onChange={(e) => setOperationalCost(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <Label>Mode Profit</Label>
                <SegmentedTabs
                  value={pricingMode}
                  onChange={setPricingMode}
                  className="w-full"
                  options={[
                    {value: 'margin', label: 'Margin'},
                    {value: 'markup', label: 'Markup'},
                  ]}
                />
              </div>
              <div>
                <Label>Target {pricingMode === 'margin' ? 'Margin' : 'Markup'} (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={pricingMode === 'margin' ? 95 : 500}
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label>Pajak / PB1 (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <Label>Komisi Platform Online (%)</Label>
              <div className="flex flex-wrap items-center gap-2">
                {COMMISSION_PRESETS.map((pct) => (
                  <Button
                    key={pct}
                    variant={Number(platformFee) === pct ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setPlatformFee(String(pct))}
                    className="font-mono"
                  >
                    {pct}%
                  </Button>
                ))}
                <Input
                  type="number"
                  min={0}
                  max={90}
                  value={platformFee}
                  onChange={(e) => setPlatformFee(e.target.value)}
                  className="w-24 font-mono tabular-nums"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Summary & Saved Recipes */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Rekomendasi Harga Jual
            </h2>

            <div className="space-y-3 font-mono tabular-nums">
              <div className="flex justify-between text-sm">
                <span className="font-sans text-zinc-500">Total Bahan Baku</span>
                <span>{formatRupiah(calc.ingredientsCost)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-sans text-zinc-500">Kemasan + Operasional</span>
                <span>{formatRupiah(calc.pack + calc.ops)}</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <span className="font-sans">Total HPP / Porsi</span>
                <span>{formatRupiah(calc.totalHpp)}</span>
              </div>
              <div className="flex justify-between text-sm text-emerald-600 dark:text-emerald-400">
                <span className="font-sans">Profit Bersih ({calc.actualMarginPct.toFixed(1)}%)</span>
                <span>+{formatRupiah(calc.profitNominal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Harga Jual Offline</p>
                <p className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                  {formatRupiah(calc.offlineWithTax)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Harga Online (+{platformFee}%)
                </p>
                <p className="text-xl font-bold font-mono tabular-nums accent-text mt-1">
                  {formatRupiah(calc.onlineWithTax)}
                </p>
              </div>
            </div>

            <CopyButton
              text={summaryText}
              label="Salin Ringkasan Kalkulasi"
              variant="primary"
              size="lg"
              className="w-full"
            />
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 accent-text" />
              <span>Resep Produk Tersimpan ({records.length})</span>
            </h3>
            {records.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Klik &ldquo;Simpan Resep&rdquo; di kanan atas untuk menyimpan perhitungan HPP ini ke IndexedDB.
              </p>
            ) : (
              <div className="space-y-2">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800/80 px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoad(rec.payload)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {rec.payload.productName}
                      </p>
                      <p className="text-xs font-mono text-zinc-500">
                        {rec.payload.ingredients.length} bahan · Margin {rec.payload.targetMarginPercent}%
                      </p>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        deleteRecord(rec.id);
                        toast.success('Resep HPP dihapus');
                      }}
                      aria-label="Hapus resep HPP"
                      className="text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
