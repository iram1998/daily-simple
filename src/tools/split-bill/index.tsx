import {useMemo, useState} from 'react';
import {Plus, Trash2, UserPlus} from 'lucide-react';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card, CardContent, CardHeader, CardTitle} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';
import {formatRupiah, formatThousandInput, parseThousandInput} from '../../lib/utils';

interface BillItem {
  id: string;
  name: string;
  priceText: string;
  assignedTo: string;
}

export default function SplitBillTool() {
  const tool = TOOL_MAP['split-bill'];
  const [activeTab, setActiveTab] = useState<'split' | 'discount'>('split');

  // Split Bill state
  const [splitMode, setSplitMode] = useState<'equal' | 'item'>('item');
  const [people, setPeople] = useState<string[]>(['Andi', 'Budi', 'Citra']);
  const [newPerson, setNewPerson] = useState('');
  const [equalSubtotalText, setEqualSubtotalText] = useState('300.000');
  const [items, setItems] = useState<BillItem[]>([
    {id: '1', name: 'Nasi Goreng Spesial', priceText: '45.000', assignedTo: 'Andi'},
    {id: '2', name: 'Ayam Bakar Madu', priceText: '52.000', assignedTo: 'Budi'},
    {id: '3', name: 'Es Kopi Susu (3x)', priceText: '60.000', assignedTo: 'SHARED'},
  ]);
  const [taxPercent, setTaxPercent] = useState('10');
  const [servicePercent, setServicePercent] = useState('5');

  // Discount Calculator state
  const [basePriceText, setBasePriceText] = useState('500.000');
  const [disc1, setDisc1] = useState('20');
  const [disc2, setDisc2] = useState('10');
  const [disc3, setDisc3] = useState('0');
  const [discTax, setDiscTax] = useState('11');

  const addPerson = () => {
    const clean = newPerson.trim();
    if (!clean || people.includes(clean)) return;
    setPeople((prev) => [...prev, clean]);
    setNewPerson('');
  };

  const removePerson = (name: string) => {
    if (people.length <= 1) return;
    setPeople((prev) => prev.filter((p) => p !== name));
    setItems((prev) =>
      prev.map((it) => (it.assignedTo === name ? {...it, assignedTo: 'SHARED'} : it)),
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: '',
        priceText: '',
        assignedTo: people[0] || 'SHARED',
      },
    ]);
  };

  const splitResult = useMemo(() => {
    const taxRate = (parseFloat(taxPercent) || 0) / 100;
    const serviceRate = (parseFloat(servicePercent) || 0) / 100;

    if (splitMode === 'equal') {
      const subtotal = parseThousandInput(equalSubtotalText);
      const service = subtotal * serviceRate;
      const tax = (subtotal + service) * taxRate;
      const grandTotal = subtotal + service + tax;
      const perPerson = people.length > 0 ? grandTotal / people.length : 0;

      return {
        subtotal,
        service,
        tax,
        grandTotal,
        breakdown: people.map((person) => ({
          person,
          subtotal: subtotal / people.length,
          service: service / people.length,
          tax: tax / people.length,
          total: perPerson,
          items: ['Bagi rata tagihan'],
        })),
      };
    }

    const perPersonSubtotal: Record<string, number> = {};
    const perPersonItems: Record<string, string[]> = {};
    people.forEach((p) => {
      perPersonSubtotal[p] = 0;
      perPersonItems[p] = [];
    });

    let totalSubtotal = 0;
    items.forEach((item) => {
      const price = parseThousandInput(item.priceText);
      if (price <= 0) return;
      totalSubtotal += price;

      if (item.assignedTo === 'SHARED' || !perPersonSubtotal.hasOwnProperty(item.assignedTo)) {
        const share = price / people.length;
        people.forEach((p) => {
          perPersonSubtotal[p] += share;
          perPersonItems[p].push(`${item.name || 'Item'} (patungan) - ${formatRupiah(share)}`);
        });
      } else {
        perPersonSubtotal[item.assignedTo] += price;
        perPersonItems[item.assignedTo].push(
          `${item.name || 'Item'} - ${formatRupiah(price)}`,
        );
      }
    });

    const totalService = totalSubtotal * serviceRate;
    const totalTax = (totalSubtotal + totalService) * taxRate;
    const grandTotal = totalSubtotal + totalService + totalTax;

    const breakdown = people.map((person) => {
      const sub = perPersonSubtotal[person] || 0;
      const ratio = totalSubtotal > 0 ? sub / totalSubtotal : 0;
      const svc = totalService * ratio;
      const tx = totalTax * ratio;
      return {
        person,
        subtotal: sub,
        service: svc,
        tax: tx,
        total: sub + svc + tx,
        items: perPersonItems[person],
      };
    });

    return {
      subtotal: totalSubtotal,
      service: totalService,
      tax: totalTax,
      grandTotal,
      breakdown,
    };
  }, [splitMode, equalSubtotalText, items, people, taxPercent, servicePercent]);

  const discountResult = useMemo(() => {
    const original = parseThousandInput(basePriceText);
    const d1 = Math.min(100, Math.max(0, parseFloat(disc1) || 0));
    const d2 = Math.min(100, Math.max(0, parseFloat(disc2) || 0));
    const d3 = Math.min(100, Math.max(0, parseFloat(disc3) || 0));
    const tx = Math.max(0, parseFloat(discTax) || 0);

    const after1 = original * (1 - d1 / 100);
    const after2 = after1 * (1 - d2 / 100);
    const after3 = after2 * (1 - d3 / 100);
    const totalDiscount = original - after3;
    const effectiveDiscountPct = original > 0 ? (totalDiscount / original) * 100 : 0;
    const taxAmount = after3 * (tx / 100);
    const finalPrice = after3 + taxAmount;

    return {original, after1, after2, after3, totalDiscount, effectiveDiscountPct, taxAmount, finalPrice};
  }, [basePriceText, disc1, disc2, disc3, discTax]);

  const formatWaPerson = (entry: (typeof splitResult.breakdown)[number]) => {
    return [
      `Halo ${entry.person}, berikut rincian patungan kamu:`,
      ...entry.items.map((it) => `• ${it}`),
      `Subtotal: ${formatRupiah(entry.subtotal)}`,
      entry.service > 0 ? `Service (${servicePercent}%): ${formatRupiah(entry.service)}` : '',
      entry.tax > 0 ? `Pajak (${taxPercent}%): ${formatRupiah(entry.tax)}` : '',
      `*Total Bayar: ${formatRupiah(entry.total)}*`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  return (
    <div>
      <ToolHeader tool={tool} />

      <div className="mb-6">
        <SegmentedTabs
          value={activeTab}
          onChange={setActiveTab}
          options={[
            {value: 'split', label: 'Split Bill'},
            {value: 'discount', label: 'Kalkulator Diskon Bertingkat'},
          ]}
        />
      </div>

      {activeTab === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Mode & People */}
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Mode & Daftar Peserta ({people.length})
                </h2>
                <SegmentedTabs
                  value={splitMode}
                  onChange={setSplitMode}
                  options={[
                    {value: 'item', label: 'Per Item'},
                    {value: 'equal', label: 'Bagi Rata'},
                  ]}
                />
              </div>

              <div className="flex gap-2">
                <Input
                  value={newPerson}
                  onChange={(e) => setNewPerson(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addPerson()}
                  placeholder="Tambah nama peserta..."
                />
                <Button variant="secondary" onClick={addPerson}>
                  <UserPlus className="w-4 h-4" />
                  <span>Tambah</span>
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {people.map((person) => (
                  <div
                    key={person}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    <span>{person}</span>
                    {people.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePerson(person)}
                        className="text-zinc-400 hover:text-rose-500"
                        aria-label={`Hapus ${person}`}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Items or Equal Subtotal */}
            <Card className="p-5 space-y-4">
              {splitMode === 'equal' ? (
                <div>
                  <Label htmlFor="equal-subtotal">Total Tagihan Sebelum Pajak & Service (Rp)</Label>
                  <Input
                    id="equal-subtotal"
                    inputMode="numeric"
                    value={equalSubtotalText}
                    onChange={(e) => setEqualSubtotalText(formatThousandInput(e.target.value))}
                    className="font-mono tabular-nums text-lg"
                  />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Daftar Pesanan
                    </h2>
                    <Button variant="outline" size="sm" onClick={addItem}>
                      <Plus className="w-4 h-4" />
                      <span>Tambah Item</span>
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pb-3 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0 last:pb-0"
                      >
                        <div className="sm:col-span-5">
                          <Input
                            value={item.name}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? {...x, name: e.target.value} : x,
                                ),
                              )
                            }
                            placeholder="Nama menu / item"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Input
                            inputMode="numeric"
                            value={item.priceText}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id
                                    ? {...x, priceText: formatThousandInput(e.target.value)}
                                    : x,
                                ),
                              )
                            }
                            placeholder="Harga"
                            className="font-mono tabular-nums text-right"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <Select
                            value={item.assignedTo}
                            onChange={(e) =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.id === item.id ? {...x, assignedTo: e.target.value} : x,
                                ),
                              )
                            }
                          >
                            <option value="SHARED">Bagi Semua</option>
                            {people.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                            aria-label="Hapus item"
                            className="text-zinc-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                <div>
                  <Label htmlFor="bill-tax">Pajak / PB1 (%)</Label>
                  <Input
                    id="bill-tax"
                    type="number"
                    min={0}
                    max={100}
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="bill-service">Service Charge (%)</Label>
                  <Input
                    id="bill-service"
                    type="number"
                    min={0}
                    max={100}
                    value={servicePercent}
                    onChange={(e) => setServicePercent(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>
            </Card>
          </div>

          {/* Right: Breakdown per Person */}
          <div className="space-y-4">
            <Card className="p-5 space-y-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Grand Total Tagihan</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {formatRupiah(splitResult.grandTotal)}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-1">
                  Subtotal {formatRupiah(splitResult.subtotal)} · Service {formatRupiah(splitResult.service)} · Pajak {formatRupiah(splitResult.tax)}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                {splitResult.breakdown.map((entry) => (
                  <div
                    key={entry.person}
                    className="py-2.5 border-b border-zinc-100 dark:border-zinc-800/70 last:border-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {entry.person}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                          Sub {formatRupiah(entry.subtotal)} + Extra {formatRupiah(entry.service + entry.tax)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold font-mono tabular-nums accent-text">
                          {formatRupiah(entry.total)}
                        </p>
                        <CopyButton
                          text={formatWaPerson(entry)}
                          label="Salin WA"
                          variant="ghost"
                          size="sm"
                          className="min-h-[30px] px-2 text-[11px] mt-1"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
          <Card>
            <CardHeader>
              <CardTitle>Input Harga & Diskon Bertingkat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="disc-base">Harga Awal (Rp)</Label>
                <Input
                  id="disc-base"
                  inputMode="numeric"
                  value={basePriceText}
                  onChange={(e) => setBasePriceText(formatThousandInput(e.target.value))}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="disc-1">Diskon 1 (%)</Label>
                  <Input
                    id="disc-1"
                    type="number"
                    min={0}
                    max={100}
                    value={disc1}
                    onChange={(e) => setDisc1(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="disc-2">Diskon 2 (%)</Label>
                  <Input
                    id="disc-2"
                    type="number"
                    min={0}
                    max={100}
                    value={disc2}
                    onChange={(e) => setDisc2(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="disc-3">Diskon 3 (%)</Label>
                  <Input
                    id="disc-3"
                    type="number"
                    min={0}
                    max={100}
                    value={disc3}
                    onChange={(e) => setDisc3(e.target.value)}
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="disc-tax">Pajak / PPN (%)</Label>
                <Input
                  id="disc-tax"
                  type="number"
                  min={0}
                  max={100}
                  value={discTax}
                  onChange={(e) => setDiscTax(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="p-5 flex flex-col justify-between space-y-5">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Harga Akhir Setelah Pajak</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                {formatRupiah(discountResult.finalPrice)}
              </p>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 font-mono tabular-nums mt-1">
                Hemat {formatRupiah(discountResult.totalDiscount)} ({discountResult.effectiveDiscountPct.toFixed(1)}% efektif)
              </p>
            </div>

            <div className="space-y-2.5 text-sm border-t border-zinc-200 dark:border-zinc-800/80 pt-4 font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Harga Awal</span>
                <span>{formatRupiah(discountResult.original)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Setelah Diskon 1 ({disc1 || 0}%)</span>
                <span>{formatRupiah(discountResult.after1)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Setelah Diskon 2 ({disc2 || 0}%)</span>
                <span>{formatRupiah(discountResult.after2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Setelah Diskon 3 ({disc3 || 0}%)</span>
                <span>{formatRupiah(discountResult.after3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 font-sans">Pajak ({discTax || 0}%)</span>
                <span>+{formatRupiah(discountResult.taxAmount)}</span>
              </div>
            </div>

            <CopyButton
              text={`Harga Awal: ${formatRupiah(discountResult.original)}\nTotal Hemat: ${formatRupiah(discountResult.totalDiscount)} (${discountResult.effectiveDiscountPct.toFixed(1)}%)\nHarga Akhir (+Pajak): ${formatRupiah(discountResult.finalPrice)}`}
              label="Salin Ringkasan"
              variant="primary"
              className="w-full"
            />
          </Card>
        </div>
      )}
    </div>
  );
}
