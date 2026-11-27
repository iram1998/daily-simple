import {useMemo, useRef, useState} from 'react';
import {QRCodeCanvas, QRCodeSVG} from 'qrcode.react';
import {Download} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';
import {downloadDataUrl, downloadText} from '../../lib/exportUtils';

type QrMode = 'text' | 'wifi' | 'whatsapp' | 'vcard';
type EccLevel = 'L' | 'M' | 'Q' | 'H';

export default function QrGeneratorTool() {
  const tool = TOOL_MAP['qr-generator'];
  const [mode, setMode] = useState<QrMode>('text');

  // Content states
  const [textValue, setTextValue] = useState('https://daily-toolbox.local');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [waPhone, setWaPhone] = useState('6281234567890');
  const [waText, setWaText] = useState('Halo, saya tertarik dengan produk Anda.');
  const [vcName, setVcName] = useState('');
  const [vcPhone, setVcPhone] = useState('');
  const [vcEmail, setVcEmail] = useState('');
  const [vcOrg, setVcOrg] = useState('');

  // Style options
  const [fgColor, setFgColor] = useState('#09090b');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [level, setLevel] = useState<EccLevel>('M');
  const [previewSize, setPreviewSize] = useState(240);

  const exportCanvasWrapRef = useRef<HTMLDivElement | null>(null);
  const exportSvgWrapRef = useRef<HTMLDivElement | null>(null);

  const qrPayload = useMemo(() => {
    if (mode === 'text') return textValue.trim() || ' ';
    if (mode === 'wifi') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiEnc};S:${esc(wifiSsid)};P:${esc(wifiPass)};;`;
    }
    if (mode === 'whatsapp') {
      const digits = waPhone.replace(/[^\d]/g, '').replace(/^0/, '62');
      const query = waText.trim() ? `?text=${encodeURIComponent(waText.trim())}` : '';
      return `https://wa.me/${digits}${query}`;
    }
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${vcName}`,
      vcOrg ? `ORG:${vcOrg}` : '',
      vcPhone ? `TEL;TYPE=CELL:${vcPhone}` : '',
      vcEmail ? `EMAIL:${vcEmail}` : '',
      'END:VCARD',
    ].filter(Boolean);
    return lines.join('\n');
  }, [mode, textValue, wifiSsid, wifiPass, wifiEnc, waPhone, waText, vcName, vcPhone, vcEmail, vcOrg]);

  const handleDownloadPng = () => {
    const canvas = exportCanvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    downloadDataUrl(dataUrl, `qrcode-${mode}-1024px.png`);
    toast.success('QR Code PNG (1024×1024px) diunduh');
  };

  const handleDownloadSvg = () => {
    const svg = exportSvgWrapRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    downloadText(svgStr, `qrcode-${mode}.svg`, 'image/svg+xml;charset=utf-8');
    toast.success('QR Code SVG diunduh');
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 space-y-5">
          <SegmentedTabs
            value={mode}
            onChange={setMode}
            options={[
              {value: 'text', label: 'URL / Teks'},
              {value: 'wifi', label: 'Wi-Fi'},
              {value: 'whatsapp', label: 'WhatsApp'},
              {value: 'vcard', label: 'VCard Kontak'},
            ]}
          />

          {mode === 'text' && (
            <div>
              <Label htmlFor="qr-text">URL atau Teks Bebas</Label>
              <Textarea
                id="qr-text"
                rows={4}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="https://contoh.com atau teks apa saja..."
              />
            </div>
          )}

          {mode === 'wifi' && (
            <div className="space-y-3">
              <div>
                <Label>Nama Jaringan (SSID)</Label>
                <Input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="Contoh: KopiLokal_5G" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Password Wi-Fi</Label>
                  <Input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Kata sandi" />
                </div>
                <div>
                  <Label>Keamanan</Label>
                  <Select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}>
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Tanpa Password</option>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {mode === 'whatsapp' && (
            <div className="space-y-3">
              <div>
                <Label>Nomor WhatsApp</Label>
                <Input
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="081234567890"
                  className="font-mono"
                />
              </div>
              <div>
                <Label>Pesan Awal (Opsional)</Label>
                <Textarea
                  rows={3}
                  value={waText}
                  onChange={(e) => setWaText(e.target.value)}
                  placeholder="Tulis pesan otomatis..."
                />
              </div>
            </div>
          )}

          {mode === 'vcard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Nama Lengkap</Label>
                <Input value={vcName} onChange={(e) => setVcName(e.target.value)} placeholder="Budi Santoso" />
              </div>
              <div>
                <Label>Nomor HP</Label>
                <Input value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} placeholder="+628123456789" className="font-mono" />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} placeholder="budi@studio.id" />
              </div>
              <div>
                <Label>Perusahaan / Usaha</Label>
                <Input value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} placeholder="Studio Digital" />
              </div>
            </div>
          )}

          {/* Styling Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
            <div>
              <Label>Warna QR</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-10 w-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-zinc-500">{fgColor}</span>
              </div>
            </div>
            <div>
              <Label>Background</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-10 w-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-zinc-500">{bgColor}</span>
              </div>
            </div>
            <div>
              <Label>Error Correction</Label>
              <Select value={level} onChange={(e) => setLevel(e.target.value as EccLevel)}>
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </Select>
            </div>
            <div>
              <Label>Preview ({previewSize}px)</Label>
              <input
                type="range"
                min={160}
                max={320}
                value={previewSize}
                onChange={(e) => setPreviewSize(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>
        </Card>

        {/* Live Preview & Export */}
        <Card className="lg:col-span-5 p-5 flex flex-col items-center justify-between gap-5">
          <div className="w-full flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Pratinjau QR Code</h2>
            <CopyButton text={qrPayload} label="Salin Payload" size="sm" />
          </div>

          <div
            className="rounded-2xl p-5 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center"
            style={{backgroundColor: bgColor}}
            ref={exportSvgWrapRef}
          >
            <QRCodeSVG
              value={qrPayload}
              size={previewSize}
              fgColor={fgColor}
              bgColor={bgColor}
              level={level}
              marginSize={2}
            />
          </div>

          {/* Hidden 1024x1024px canvas for crisp high-res PNG download */}
          <div className="hidden" ref={exportCanvasWrapRef} aria-hidden="true">
            <QRCodeCanvas
              value={qrPayload}
              size={1024}
              fgColor={fgColor}
              bgColor={bgColor}
              level={level}
              marginSize={2}
            />
          </div>

          <div className="w-full grid grid-cols-2 gap-3">
            <Button variant="primary" size="lg" onClick={handleDownloadPng} className="w-full">
              <Download className="w-4 h-4" />
              <span>Unduh PNG</span>
            </Button>
            <Button variant="outline" size="lg" onClick={handleDownloadSvg} className="w-full">
              <Download className="w-4 h-4" />
              <span>Unduh SVG</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
