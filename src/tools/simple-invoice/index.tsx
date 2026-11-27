import {useEffect, useMemo, useState} from 'react';
import {jsPDF} from 'jspdf';
import {Download, Plus, Printer, Save, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {formatDateID, formatRupiah, getLocalDateString} from '../../lib/utils';

interface BusinessProfilePayload {
  businessName: string;
  address: string;
  phone: string;
  bankInfo: string;
  footerNote: string;
}

interface InvoiceItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

export default function SimpleInvoiceTool() {
  const tool = TOOL_MAP['simple-invoice'];
  const {records: profiles, addRecord: addProfile, updateRecord: updateProfile} =
    useToolStorage<BusinessProfilePayload>('simple-invoice', 'profile');

  const savedProfile = profiles[0];

  const [businessName, setBusinessName] = useState('Studio Digital Creative');
  const [address, setAddress] = useState('Jl. Merdeka No. 45, Jakarta');
  const [phone, setPhone] = useState('081234567890');
  const [bankInfo, setBankInfo] = useState('BCA 987654321 a/n Studio Digital');
  const [footerNote, setFooterNote] = useState('Terima kasih atas kerja sama Anda.');
  const [loadedProfile, setLoadedProfile] = useState(false);

  useEffect(() => {
    if (savedProfile && !loadedProfile) {
      setBusinessName(savedProfile.payload.businessName);
      setAddress(savedProfile.payload.address);
      setPhone(savedProfile.payload.phone);
      setBankInfo(savedProfile.payload.bankInfo);
      setFooterNote(savedProfile.payload.footerNote);
      setLoadedProfile(true);
    }
  }, [savedProfile, loadedProfile]);

  const [clientName, setClientName] = useState('PT Maju Bersama');
  const [clientAddress, setClientAddress] = useState('Jakarta Selatan');
  const [invoiceNumber, setInvoiceNumber] = useState(() => `INV-${getLocalDateString().replace(/-/g, '')}-001`);
  const [invoiceDate, setInvoiceDate] = useState(() => getLocalDateString());
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return getLocalDateString(d);
  });
  const [taxPercent, setTaxPercent] = useState('0');
  const [discountNominal, setDiscountNominal] = useState('0');
  const [items, setItems] = useState<InvoiceItem[]>([
    {id: '1', name: 'Jasa Desain Landing Page', qty: 1, price: 2500000},
    {id: '2', name: 'Setup Domain & SSL', qty: 1, price: 350000},
  ]);

  const calc = useMemo(() => {
    const subtotal = items.reduce((sum, it) => sum + it.qty * it.price, 0);
    const discount = Math.max(0, parseFloat(discountNominal) || 0);
    const afterDisc = Math.max(0, subtotal - discount);
    const taxRate = Math.max(0, parseFloat(taxPercent) || 0) / 100;
    const taxAmount = afterDisc * taxRate;
    const grandTotal = afterDisc + taxAmount;
    return {subtotal, discount, taxAmount, grandTotal};
  }, [items, discountNominal, taxPercent]);

  const handleSaveProfile = async () => {
    const payload: BusinessProfilePayload = {
      businessName: businessName.trim(),
      address: address.trim(),
      phone: phone.trim(),
      bankInfo: bankInfo.trim(),
      footerNote: footerNote.trim(),
    };
    if (savedProfile) {
      await updateProfile(savedProfile.id, payload);
    } else {
      await addProfile(payload);
    }
    toast.success('Profil bisnis disimpan ke IndexedDB');
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({unit: 'pt', format: 'a4'});
    const margin = 44;
    let y = 52;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(businessName || 'INVOICE', margin, y);

    doc.setFontSize(20);
    doc.text('INVOICE', 551, y, {align: 'right'});
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(90);
    if (address) {
      doc.text(address, margin, y);
      y += 13;
    }
    if (phone) {
      doc.text(`Telp: ${phone}`, margin, y);
      y += 13;
    }

    // Invoice metadata right side
    doc.setTextColor(30);
    doc.text(`No: ${invoiceNumber}`, 551, 70, {align: 'right'});
    doc.text(`Tanggal: ${formatDateID(invoiceDate)}`, 551, 84, {align: 'right'});
    doc.text(`Jatuh Tempo: ${formatDateID(dueDate)}`, 551, 98, {align: 'right'});

    y = Math.max(y + 16, 122);
    doc.setDrawColor(220);
    doc.line(margin, y, 551, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Ditagihkan Kepada:', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.text(clientName || '-', margin, y);
    if (clientAddress) {
      y += 13;
      doc.setTextColor(90);
      doc.text(clientAddress, margin, y);
    }

    y += 26;
    doc.setTextColor(30);
    doc.setFillColor(244, 244, 245);
    doc.rect(margin, y - 13, 507, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Deskripsi Item', margin + 8, y);
    doc.text('Qty', 350, y, {align: 'right'});
    doc.text('Harga', 440, y, {align: 'right'});
    doc.text('Subtotal', 543, y, {align: 'right'});
    y += 22;

    doc.setFont('helvetica', 'normal');
    items.forEach((it) => {
      doc.text(it.name || '-', margin + 8, y);
      doc.text(String(it.qty), 350, y, {align: 'right'});
      doc.text(formatRupiah(it.price), 440, y, {align: 'right'});
      doc.text(formatRupiah(it.qty * it.price), 543, y, {align: 'right'});
      y += 19;
    });

    y += 10;
    doc.line(330, y, 551, y);
    y += 18;
    doc.text('Subtotal:', 430, y, {align: 'right'});
    doc.text(formatRupiah(calc.subtotal), 543, y, {align: 'right'});
    y += 16;

    if (calc.discount > 0) {
      doc.text('Diskon:', 430, y, {align: 'right'});
      doc.text(`-${formatRupiah(calc.discount)}`, 543, y, {align: 'right'});
      y += 16;
    }
    if (calc.taxAmount > 0) {
      doc.text(`Pajak (${taxPercent}%):`, 430, y, {align: 'right'});
      doc.text(formatRupiah(calc.taxAmount), 543, y, {align: 'right'});
      y += 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('TOTAL:', 430, y + 4, {align: 'right'});
    doc.text(formatRupiah(calc.grandTotal), 543, y + 4, {align: 'right'});

    y += 38;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Informasi Pembayaran:', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.text(bankInfo || '-', margin, y);

    if (footerNote) {
      y += 28;
      doc.setTextColor(110);
      doc.text(footerNote, margin, y);
    }

    doc.save(`${invoiceNumber || 'invoice'}.pdf`);
    toast.success('File PDF invoice berhasil diunduh');
  };

  return (
    <div className="space-y-5">
      <ToolHeader
        tool={tool}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveProfile} className="min-h-[40px]">
              <Save className="w-4 h-4" />
              <span className="hidden sm:inline">Simpan Profil</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} className="min-h-[40px]">
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Cetak</span>
            </Button>
            <Button variant="primary" size="sm" onClick={handleExportPdf} className="min-h-[40px]">
              <Download className="w-4 h-4" />
              <span>Unduh PDF</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Form Inputs */}
        <div className="xl:col-span-6 space-y-5">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Profil Usaha Pengirim
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Nama Usaha</Label>
                <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </div>
              <div>
                <Label>Telepon / WA</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="font-mono" />
              </div>
              <div className="sm:col-span-2">
                <Label>Alamat</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <Label>Info Rekening Pembayaran</Label>
                <Input value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} />
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Detail Klien & Nomor Invoice
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Nama Klien</Label>
                <Input value={clientName} onChange={(e) => setClientName(e.target.value)} />
              </div>
              <div>
                <Label>Nomor Invoice</Label>
                <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="font-mono" />
              </div>
              <div className="sm:col-span-2">
                <Label>Alamat Klien</Label>
                <Input value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} />
              </div>
              <div>
                <Label>Tanggal Invoice</Label>
                <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="font-mono" />
              </div>
              <div>
                <Label>Jatuh Tempo</Label>
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="font-mono" />
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Daftar Item Tagihan
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    {id: String(Date.now()), name: '', qty: 1, price: 0},
                  ])
                }
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Item</span>
              </Button>
            </div>

            <div className="space-y-2.5">
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <Input
                      value={item.name}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === item.id ? {...x, name: e.target.value} : x)),
                        )
                      }
                      placeholder="Nama barang/jasa"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? {...x, qty: Math.max(1, parseInt(e.target.value, 10) || 1)} : x,
                          ),
                        )
                      }
                      className="font-mono tabular-nums text-right"
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      type="number"
                      min={0}
                      value={item.price}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? {...x, price: Math.max(0, parseFloat(e.target.value) || 0)} : x,
                          ),
                        )
                      }
                      className="font-mono tabular-nums text-right"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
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

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
              <div>
                <Label>Pajak / PPN (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label>Diskon Nominal (Rp)</Label>
                <Input
                  type="number"
                  min={0}
                  value={discountNominal}
                  onChange={(e) => setDiscountNominal(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <Label>Catatan Kaki (Footer)</Label>
              <Textarea rows={2} value={footerNote} onChange={(e) => setFooterNote(e.target.value)} />
            </div>
          </Card>
        </div>

        {/* Live Printable Invoice Preview */}
        <div className="xl:col-span-6">
          <div
            id="invoice-print-area"
            className="rounded-2xl border border-zinc-200 bg-white text-zinc-900 p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row justify-between gap-4 pb-5 border-b border-zinc-200">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-zinc-900">
                  {businessName || 'Nama Usaha'}
                </h2>
                <p className="text-xs text-zinc-500 mt-1">{address}</p>
                <p className="text-xs text-zinc-500 font-mono">{phone}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-lg font-bold tracking-wider text-zinc-900">INVOICE</p>
                <p className="text-xs font-mono text-zinc-600 mt-1">{invoiceNumber}</p>
                <p className="text-xs text-zinc-500">Tanggal: {formatDateID(invoiceDate)}</p>
                <p className="text-xs text-zinc-500">Jatuh Tempo: {formatDateID(dueDate)}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-500">Ditagihkan Kepada</p>
              <p className="text-sm font-semibold text-zinc-900 mt-0.5">{clientName || '-'}</p>
              <p className="text-xs text-zinc-500">{clientAddress}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-2 text-left font-medium">Item</th>
                    <th className="py-2 text-right font-medium">Qty</th>
                    <th className="py-2 text-right font-medium">Harga</th>
                    <th className="py-2 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 font-medium text-zinc-900">{it.name || '-'}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{it.qty}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {formatRupiah(it.price)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                        {formatRupiah(it.qty * it.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-3 border-t border-zinc-200">
              <div className="w-full sm:w-64 space-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans text-zinc-500">Subtotal</span>
                  <span>{formatRupiah(calc.subtotal)}</span>
                </div>
                {calc.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span className="font-sans">Diskon</span>
                    <span>-{formatRupiah(calc.discount)}</span>
                  </div>
                )}
                {calc.taxAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="font-sans text-zinc-500">Pajak ({taxPercent}%)</span>
                    <span>{formatRupiah(calc.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold pt-2 border-t border-zinc-200 text-zinc-900">
                  <span className="font-sans">Total Akhir</span>
                  <span>{formatRupiah(calc.grandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 space-y-2 text-xs">
              <div>
                <p className="font-semibold text-zinc-700">Pembayaran:</p>
                <p className="text-zinc-600">{bankInfo}</p>
              </div>
              {footerNote && <p className="text-zinc-500 pt-2">{footerNote}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
