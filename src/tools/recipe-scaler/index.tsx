import {useMemo, useState} from 'react';
import {BookmarkCheck, Plus, Save, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton} from '../../components/ui/Primitives';
import {formatNumber} from '../../lib/utils';

interface RecipeIngredient {
  name: string;
  amount: number;
  unit: string;
}

interface RecipePayload {
  recipeName: string;
  baseServings: number;
  ingredients: RecipeIngredient[];
}

function smartUnitFormat(amount: number, unit: string): {display: string; hint?: string} {
  if (unit === 'g' && amount >= 1000) {
    return {
      display: `${formatNumber(amount, 1)} g`,
      hint: `≈ ${formatNumber(amount / 1000, 2)} kg`,
    };
  }
  if (unit === 'ml' && amount >= 1000) {
    return {
      display: `${formatNumber(amount, 1)} ml`,
      hint: `≈ ${formatNumber(amount / 1000, 2)} L`,
    };
  }
  if (unit === 'kg' && amount > 0 && amount < 0.1) {
    return {
      display: `${formatNumber(amount, 3)} kg`,
      hint: `≈ ${formatNumber(amount * 1000, 1)} g`,
    };
  }
  return {display: `${formatNumber(amount, 2)} ${unit}`};
}

export default function RecipeScalerTool() {
  const tool = TOOL_MAP['recipe-scaler'];
  const {records, addRecord, deleteRecord} = useToolStorage<RecipePayload>('recipe-scaler', 'recipe');

  const [recipeName, setRecipeName] = useState('Adonan Pizza Utama');
  const [baseServings, setBaseServings] = useState('2');
  const [targetServings, setTargetServings] = useState('6');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([
    {name: 'Tepung Terigu High Protein', amount: 500, unit: 'g'},
    {name: 'Air Hangat', amount: 320, unit: 'ml'},
    {name: 'Ragi Instan', amount: 7, unit: 'g'},
    {name: 'Minyak Zaitun', amount: 30, unit: 'ml'},
  ]);

  const base = Math.max(0.1, parseFloat(baseServings) || 1);
  const target = Math.max(0.1, parseFloat(targetServings) || 1);
  const ratio = target / base;

  const scaledList = useMemo(
    () =>
      ingredients.map((ing) => {
        const scaled = (ing.amount / base) * target;
        return {
          ...ing,
          scaled,
          formatted: smartUnitFormat(scaled, ing.unit),
        };
      }),
    [ingredients, base, target],
  );

  const shoppingListText = useMemo(() => {
    const lines = [
      `Daftar Bahan: ${recipeName || 'Resep'} (${formatNumber(target, 1)} porsi)`,
      ...scaledList
        .filter((i) => i.name.trim())
        .map(
          (i) =>
            `- ${i.name}: ${i.formatted.display}${i.formatted.hint ? ` (${i.formatted.hint})` : ''}`,
        ),
    ];
    return lines.join('\n');
  }, [recipeName, target, scaledList]);

  const handleSaveRecipe = async () => {
    if (!recipeName.trim()) {
      toast.error('Isi nama resep sebelum menyimpan');
      return;
    }
    await addRecord({
      recipeName: recipeName.trim(),
      baseServings: base,
      ingredients: ingredients.filter((i) => i.name.trim()),
    });
    toast.success(`Resep "${recipeName}" disimpan ke IndexedDB`);
  };

  const handleLoadRecipe = (payload: RecipePayload) => {
    setRecipeName(payload.recipeName);
    setBaseServings(String(payload.baseServings));
    setTargetServings(String(payload.baseServings));
    setIngredients(payload.ingredients);
    toast.success(`Resep "${payload.recipeName}" dimuat`);
  };

  return (
    <div className="space-y-5">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleSaveRecipe} className="min-h-[40px]">
            <Save className="w-4 h-4" />
            <span>Simpan Resep</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor */}
        <Card className="lg:col-span-7 p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <Label>Nama Resep</Label>
              <Input
                value={recipeName}
                onChange={(e) => setRecipeName(e.target.value)}
                placeholder="Nama resep atau batch"
              />
            </div>
            <div>
              <Label>Porsi Awal</Label>
              <Input
                type="number"
                step="0.5"
                min={0.1}
                value={baseServings}
                onChange={(e) => setBaseServings(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <Label>Porsi Target</Label>
              <Input
                type="number"
                step="0.5"
                min={0.1}
                value={targetServings}
                onChange={(e) => setTargetServings(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <Label>Pengali Cepat</Label>
              <div className="flex gap-1.5">
                {[0.5, 2, 5].map((m) => (
                  <Button
                    key={m}
                    variant="outline"
                    size="sm"
                    onClick={() => setTargetServings(String(parseFloat((base * m).toFixed(2))))}
                    className="flex-1 font-mono"
                  >
                    {m}x
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Daftar Bahan Awal
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setIngredients((prev) => [...prev, {name: '', amount: 100, unit: 'g'}])
                }
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Bahan</span>
              </Button>
            </div>

            {ingredients.map((ing, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5 sm:col-span-6">
                  <Input
                    value={ing.name}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((x, i) => (i === idx ? {...x, name: e.target.value} : x)),
                      )
                    }
                    placeholder="Nama bahan"
                  />
                </div>
                <div className="col-span-3">
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    value={ing.amount}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((x, i) =>
                          i === idx ? {...x, amount: parseFloat(e.target.value) || 0} : x,
                        ),
                      )
                    }
                    className="font-mono tabular-nums text-right"
                  />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <Select
                    value={ing.unit}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((x, i) => (i === idx ? {...x, unit: e.target.value} : x)),
                      )
                    }
                  >
                    {['g', 'kg', 'ml', 'L', 'sdm', 'sdt', 'pcs', 'siung'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="col-span-1 flex justify-end">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Hapus bahan"
                    className="text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Scaled Output & Saved Presets */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Skala {formatNumber(ratio, 2)}x ({formatNumber(target, 1)} porsi)
                </p>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Takaran Disesuaikan
                </h2>
              </div>
              <CopyButton text={shoppingListText} label="Salin Belanja" variant="primary" />
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {scaledList.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2.5 gap-3">
                  <span className="text-sm text-zinc-800 dark:text-zinc-200 truncate">
                    {item.name || 'Bahan tanpa nama'}
                  </span>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold font-mono tabular-nums accent-text">
                      {item.formatted.display}
                    </span>
                    {item.formatted.hint && (
                      <p className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {item.formatted.hint}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Saved Recipes in IndexedDB */}
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 accent-text" />
              <span>Resep Tersimpan ({records.length})</span>
            </h3>
            {records.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Belum ada resep tersimpan. Klik &ldquo;Simpan Resep&rdquo; di atas untuk menyimpannya di IndexedDB.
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
                      onClick={() => handleLoadRecipe(rec.payload)}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {rec.payload.recipeName}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums">
                        {rec.payload.baseServings} porsi · {rec.payload.ingredients.length} bahan
                      </p>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        deleteRecord(rec.id);
                        toast.success('Resep dihapus');
                      }}
                      aria-label="Hapus resep"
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
