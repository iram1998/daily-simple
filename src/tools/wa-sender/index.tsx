import {useMemo, useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {ExternalLink, History, Send, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton} from '../../components/ui/Primitives';
interface WaHistoryPayload {
  phone: string;
  label: string;
}

interface SnippetReference {
  title: string;
  category: string;
  content: string;
}

const COUNTRY_CODES = [
  {code: '62', label: '+62 (Indonesia)'},
  {code: '65', label: '+65 (Singapura)'},
  {code: '60', label: '+60 (Malaysia)'},
  {code: '1', label: '+1 (AS / Kanada)'},
  {code: '44', label: '+44 (Inggris)'},
  {code: '81', label: '+81 (Jepang)'},
  {code: '61', label: '+61 (Australia)'},
];

function sanitizePhoneNumber(raw: string, countryCode: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return countryCode + digits.slice(1);
  }
  if (digits.startsWith(countryCode)) {
    return digits;
  }
  return countryCode + digits;
}

export default function WaSenderTool() {
  const tool = TOOL_MAP['wa-sender'];
  const {records: history, addRecord: addHistory, deleteRecord: deleteHistory} =
    useToolStorage<WaHistoryPayload>('wa-sender', 'history');
  const {records: snippets} = useToolStorage<SnippetReference>(
    'message-snippets',
    'snippet',
  );

  const [countryCode, setCountryCode] = useState('62');
  const [phoneInput, setPhoneInput] = useState('');
  const [message, setMessage] = useState('');

  const sanitizedNumber = useMemo(
    () => sanitizePhoneNumber(phoneInput, countryCode),
    [phoneInput, countryCode],
  );

  const waUrl = useMemo(() => {
    if (!sanitizedNumber) return '';
    const encoded = message.trim() ? `?text=${encodeURIComponent(message.trim())}` : '';
    return `https://wa.me/${sanitizedNumber}${encoded}`;
  }, [sanitizedNumber, message]);

  const recent5 = useMemo(() => {
    const seen = new Set<string>();
    const unique: typeof history = [];
    for (const item of history) {
      if (!seen.has(item.payload.phone)) {
        seen.add(item.payload.phone);
        unique.push(item);
      }
      if (unique.length >= 5) break;
    }
    return unique;
  }, [history]);

  const saveNumberToHistory = async () => {
    if (!sanitizedNumber) return;
    const alreadyTop = recent5[0]?.payload.phone === sanitizedNumber;
    if (!alreadyTop) {
      await addHistory({
        phone: sanitizedNumber,
        label: `+${sanitizedNumber}`,
      });
    }
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="wa-cc">Kode Negara</Label>
              <Select
                id="wa-cc"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="wa-phone">Nomor WhatsApp</Label>
              <Input
                id="wa-phone"
                inputMode="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          {sanitizedNumber && (
            <p className="text-xs text-zinc-500 font-mono">
              Format bersih: <strong className="text-emerald-600 dark:text-emerald-400">+{sanitizedNumber}</strong>
            </p>
          )}

          {snippets.length > 0 && (
            <div>
              <Label htmlFor="wa-snippet">Sisipkan dari Message Snippets</Label>
              <Select
                id="wa-snippet"
                defaultValue=""
                onChange={(e) => {
                  const found = snippets.find((s) => s.id === e.target.value);
                  if (found) {
                    setMessage(found.payload.content);
                    toast.success(`Template "${found.payload.title}" dimasukkan`);
                  }
                }}
              >
                <option value="">-- Pilih template pesan tersimpan --</option>
                {snippets.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.payload.category}] {s.payload.title}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="wa-msg">Isi Pesan (Opsional)</Label>
            <Textarea
              id="wa-msg"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Halo Kak, terima kasih sudah menghubungi kami..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={saveNumberToHistory}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Buka WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            ) : (
              <Button variant="primary" size="lg" disabled>
                <Send className="w-4 h-4" />
                <span>Buka WhatsApp</span>
              </Button>
            )}
            <CopyButton text={waUrl} label="Salin Link wa.me" variant="outline" size="lg" />
          </div>
        </Card>

        {/* QR & Recent 5 History */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 flex flex-col items-center text-center gap-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 self-start">
              QR Link WhatsApp
            </h2>
            {waUrl ? (
              <div className="p-4 bg-white rounded-2xl border border-zinc-200">
                <QRCodeSVG value={waUrl} size={180} fgColor="#09090b" bgColor="#ffffff" />
              </div>
            ) : (
              <div className="h-44 w-full rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 flex items-center justify-center text-xs text-zinc-400">
                Masukkan nomor HP untuk membuat QR WhatsApp
              </div>
            )}
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Pindai QR ini dari HP Anda untuk langsung membuka chat tanpa mengetik ulang nomor.
            </p>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <History className="w-4 h-4 accent-text" />
              <span>5 Nomor Terakhir</span>
            </h3>
            {recent5.length === 0 ? (
              <p className="text-xs text-zinc-500">Belum ada riwayat nomor yang dikirim.</p>
            ) : (
              <div className="space-y-1.5">
                {recent5.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800/80 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => setPhoneInput(item.payload.phone)}
                      className="text-sm font-mono tabular-nums text-zinc-800 dark:text-zinc-200 hover:accent-text"
                    >
                      +{item.payload.phone}
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteHistory(item.id)}
                      aria-label="Hapus riwayat"
                      className="min-h-[30px] min-w-[30px] text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
