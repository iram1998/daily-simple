import {useMemo, useState} from 'react';
import {Check, Copy, MessageSquareText, Plus, Search, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {useCopyToClipboard} from '../../hooks/useCopyToClipboard';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState, ModalDialog, SegmentedTabs} from '../../components/ui/Primitives';

export interface MessageSnippetPayload {
  title: string;
  category: 'Order' | 'Rekening' | 'CS' | 'Custom';
  content: string;
  usageCount: number;
}

const CATEGORIES: Array<MessageSnippetPayload['category']> = ['Order', 'Rekening', 'CS', 'Custom'];

function extractPlaceholders(text: string): string[] {
  const matches = text.match(/\{\{([^}]+)\}\}/g) || [];
  return Array.from(new Set(matches.map((m) => m.slice(2, -2).trim()).filter(Boolean)));
}

export default function MessageSnippetsTool() {
  const tool = TOOL_MAP['message-snippets'];
  const {records, addRecord, updateRecord, deleteRecord} =
    useToolStorage<MessageSnippetPayload>('message-snippets', 'snippet');
  const {copy, isCopied} = useCopyToClipboard();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MessageSnippetPayload['category']>('Order');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | MessageSnippetPayload['category']>('all');

  // Placeholder fill modal
  const [activeFillId, setActiveFillId] = useState<string | null>(null);
  const [placeholderValues, setPlaceholderValues] = useState<Record<string, string>>({});

  const activeFillRecord = records.find((r) => r.id === activeFillId) || null;
  const activePlaceholders = useMemo(
    () => (activeFillRecord ? extractPlaceholders(activeFillRecord.payload.content) : []),
    [activeFillRecord],
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Judul dan isi template wajib diisi');
      return;
    }
    await addRecord({
      title: title.trim(),
      category,
      content: content.trim(),
      usageCount: 0,
    });
    setTitle('');
    setContent('');
    toast.success('Template pesan disimpan');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (filterCat !== 'all' && r.payload.category !== filterCat) return false;
      if (!q) return true;
      return (
        r.payload.title.toLowerCase().includes(q) ||
        r.payload.content.toLowerCase().includes(q) ||
        r.payload.category.toLowerCase().includes(q)
      );
    });
  }, [records, search, filterCat]);

  const handleCopyClick = async (rec: (typeof records)[number]) => {
    const vars = extractPlaceholders(rec.payload.content);
    if (vars.length > 0) {
      setActiveFillId(rec.id);
      const init: Record<string, string> = {};
      vars.forEach((v) => {
        init[v] = '';
      });
      setPlaceholderValues(init);
      return;
    }
    await copy(rec.payload.content, rec.id);
    await updateRecord(rec.id, {usageCount: (rec.payload.usageCount || 0) + 1});
  };

  const filledPreview = useMemo(() => {
    if (!activeFillRecord) return '';
    return activeFillRecord.payload.content.replace(/\{\{([^}]+)\}\}/g, (_, key: string) => {
      const k = key.trim();
      return placeholderValues[k] || `{{${k}}}`;
    });
  }, [activeFillRecord, placeholderValues]);

  const handleConfirmFilledCopy = async () => {
    if (!activeFillRecord) return;
    await copy(filledPreview, activeFillRecord.id);
    await updateRecord(activeFillRecord.id, {
      usageCount: (activeFillRecord.payload.usageCount || 0) + 1,
    });
    setActiveFillId(null);
  };

  return (
    <div className="space-y-6">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Form */}
        <Card className="lg:col-span-4 p-5 h-fit">
          <form onSubmit={handleAdd} className="space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Buat Template Baru
            </h2>
            <div>
              <Label htmlFor="sn-title">Judul Template</Label>
              <Input
                id="sn-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Info Rekening Pembayaran"
              />
            </div>
            <div>
              <Label htmlFor="sn-cat">Kategori</Label>
              <Select
                id="sn-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MessageSnippetPayload['category'])}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="sn-body">Isi Pesan (Gunakan {'{{nama}}'} untuk variabel)</Label>
              <Textarea
                id="sn-body"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Halo {{nama}}, total pesanan Anda {{nominal}}. Silakan transfer via BCA 1234567890."
              />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full">
              <Plus className="w-4 h-4" />
              <span>Simpan Template</span>
            </Button>
          </form>
        </Card>

        {/* Grid of Snippets */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari template pesan..."
                className="pl-10"
              />
            </div>
            <SegmentedTabs
              value={filterCat}
              onChange={setFilterCat}
              options={[
                {value: 'all', label: 'Semua'},
                ...CATEGORIES.map((c) => ({value: c, label: c})),
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={MessageSquareText}
              title="Belum ada template pesan"
              description="Buat template balasan cepat dengan variabel dinamis seperti {{nama}} atau {{nominal}} di formulir samping."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((rec) => {
                const vars = extractPlaceholders(rec.payload.content);
                const copied = isCopied(rec.id);
                return (
                  <Card key={rec.id} className="p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-zinc-500">
                            {rec.payload.category} · Dipakai{' '}
                            <span className="font-mono tabular-nums">{rec.payload.usageCount || 0}x</span>
                          </p>
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                            {rec.payload.title}
                          </h3>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            deleteRecord(rec.id);
                            toast.success('Template dihapus');
                          }}
                          aria-label="Hapus template"
                          className="min-h-[32px] min-w-[32px] text-zinc-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-2.5 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                        {rec.payload.content}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/70">
                      <span className="text-[11px] font-mono text-zinc-400 truncate">
                        {vars.length > 0 ? `Variabel: ${vars.join(', ')}` : 'Siap salin instan'}
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleCopyClick(rec)}
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{vars.length > 0 ? 'Isi & Salin' : 'Salin'}</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Placeholder Modal */}
      <ModalDialog
        open={Boolean(activeFillRecord)}
        onClose={() => setActiveFillId(null)}
        title={activeFillRecord ? `Isi Variabel: ${activeFillRecord.payload.title}` : ''}
        description="Isi nilai variabel di bawah sebelum menyalin pesan."
      >
        <div className="space-y-4">
          {activePlaceholders.map((key) => (
            <div key={key}>
              <Label htmlFor={`ph-${key}`}>{key}</Label>
              <Input
                id={`ph-${key}`}
                value={placeholderValues[key] || ''}
                onChange={(e) =>
                  setPlaceholderValues((prev) => ({...prev, [key]: e.target.value}))
                }
                placeholder={`Masukkan ${key}...`}
              />
            </div>
          ))}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
            {filledPreview}
          </div>
          <Button variant="primary" className="w-full" onClick={handleConfirmFilledCopy}>
            <Copy className="w-4 h-4" />
            <span>Salin Pesan Siap Kirim</span>
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
