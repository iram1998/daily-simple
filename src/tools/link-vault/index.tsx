import {useMemo, useState} from 'react';
import {Bookmark, ExternalLink, Globe, Plus, Search, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, EmptyState, SegmentedTabs} from '../../components/ui/Primitives';

interface LinkVaultPayload {
  title: string;
  url: string;
  category: string;
  note: string;
}

const DEFAULT_CATS = ['Dev', 'Bisnis', 'Desain', 'Referensi', 'Pribadi'];

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

function FaviconAvatar({domain, title}: {domain: string; title: string}) {
  const [failed, setFailed] = useState(false);

  if (!domain || failed) {
    return (
      <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0">
        <Globe className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
      alt={`Favicon ${title}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white p-1.5 object-contain shrink-0"
    />
  );
}

export default function LinkVaultTool() {
  const tool = TOOL_MAP['link-vault'];
  const {records, addRecord, deleteRecord} = useToolStorage<LinkVaultPayload>('link-vault', 'link');

  const [title, setTitle] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [category, setCategory] = useState('Dev');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = normalizeUrl(urlInput);
    const domain = extractDomain(url);
    if (!url || !domain) {
      toast.error('Masukkan URL yang valid (contoh: https://tailwindcss.com/docs)');
      return;
    }
    await addRecord({
      title: title.trim() || domain,
      url,
      category,
      note: note.trim(),
    });
    setTitle('');
    setUrlInput('');
    setNote('');
    toast.success('Tautan disimpan ke Link Vault');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedCat !== 'all' && r.payload.category !== selectedCat) return false;
      if (!q) return true;
      return (
        r.payload.title.toLowerCase().includes(q) ||
        r.payload.url.toLowerCase().includes(q) ||
        r.payload.note.toLowerCase().includes(q)
      );
    });
  }, [records, search, selectedCat]);

  return (
    <div className="space-y-6">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Input */}
        <Card className="lg:col-span-4 p-5 h-fit">
          <form onSubmit={handleAdd} className="space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Simpan Tautan Baru
            </h2>
            <div>
              <Label htmlFor="lv-title">Judul Tautan</Label>
              <Input
                id="lv-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Dokumentasi Tailwind CSS"
              />
            </div>
            <div>
              <Label htmlFor="lv-url">URL</Label>
              <Input
                id="lv-url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://tailwindcss.com/docs"
                className="font-mono text-xs"
              />
            </div>
            <div>
              <Label htmlFor="lv-cat">Kategori</Label>
              <Select id="lv-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {DEFAULT_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="lv-note">Catatan Singkat (Opsional)</Label>
              <Input
                id="lv-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Referensi class utility styling"
              />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full">
              <Plus className="w-4 h-4" />
              <span>Simpan Tautan</span>
            </Button>
          </form>
        </Card>

        {/* Saved Links Grid */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, domain, atau catatan..."
                className="pl-10"
              />
            </div>
            <SegmentedTabs
              value={selectedCat}
              onChange={setSelectedCat}
              options={[
                {value: 'all', label: 'Semua'},
                ...DEFAULT_CATS.map((c) => ({value: c, label: c})),
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="Link Vault masih kosong"
              description="Simpan situs kerja, dokumentasi, atau referensi harian Anda di sini agar selalu mudah ditemukan."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((rec) => {
                const domain = extractDomain(rec.payload.url);
                return (
                  <Card key={rec.id} className="p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <FaviconAvatar domain={domain} title={rec.payload.title} />
                        <div className="min-w-0">
                          <p className="text-[11px] text-zinc-500">
                            {rec.payload.category} · {domain}
                          </p>
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                            {rec.payload.title}
                          </h3>
                          {rec.payload.note && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                              {rec.payload.note}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          deleteRecord(rec.id);
                          toast.success('Tautan dihapus');
                        }}
                        aria-label="Hapus tautan"
                        className="min-h-[32px] min-w-[32px] text-zinc-400 hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/70">
                      <a
                        href={rec.payload.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium accent-text hover:underline"
                      >
                        <span>Buka Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <CopyButton text={rec.payload.url} label="Salin URL" size="sm" />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
