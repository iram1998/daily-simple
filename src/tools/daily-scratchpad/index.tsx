import {useEffect, useMemo, useRef, useState} from 'react';
import {Download, Eye, PenLine, Plus, Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {useToolStorage} from '../../hooks/useToolStorage';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton} from '../../components/ui/Primitives';
import {downloadText} from '../../lib/exportUtils';

export interface ScratchpadPayload {
  title: string;
  content: string;
  mode: 'plain' | 'markdown';
}

function renderSafeMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    if (line.startsWith('### ')) {
      return (
        <h3 key={i} className="text-base font-semibold mt-3 mb-1">
          {line.slice(4)}
        </h3>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <h2 key={i} className="text-lg font-semibold mt-4 mb-1.5">
          {line.slice(3)}
        </h2>
      );
    }
    if (line.startsWith('# ')) {
      return (
        <h1 key={i} className="text-xl font-bold mt-4 mb-2">
          {line.slice(2)}
        </h1>
      );
    }
    if (/^[-*]\s+/.test(line)) {
      return (
        <li key={i} className="ml-5 list-disc">
          {line.replace(/^[-*]\s+/, '')}
        </li>
      );
    }
    if (/^\d+\.\s+/.test(line)) {
      return (
        <p key={i} className="pl-2">
          {line}
        </p>
      );
    }
    if (!line.trim()) return <div key={i} className="h-3" />;
    return (
      <p key={i} className="leading-relaxed">
        {line}
      </p>
    );
  });
}

export default function DailyScratchpadTool() {
  const tool = TOOL_MAP['daily-scratchpad'];
  const {records, isLoading, addRecord, updateRecord, deleteRecord} =
    useToolStorage<ScratchpadPayload>('daily-scratchpad', 'note');

  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  const debounceRef = useRef<number | null>(null);
  const seededRef = useRef(false);

  // Create initial default note if DB is empty
  useEffect(() => {
    if (!isLoading && records.length === 0 && !seededRef.current) {
      seededRef.current = true;
      addRecord({
        title: 'Catatan Utama',
        content: '# Ide Harian\n- Catat angka, teks, atau draf cepat di sini.\n- Semua tersimpan otomatis di IndexedDB.',
        mode: 'markdown',
      }).then((id) => setActiveId(id));
    }
  }, [isLoading, records.length, addRecord]);

  // Select active record
  const activeRecord = useMemo(() => {
    if (records.length === 0) return null;
    return records.find((r) => r.id === activeId) || records[0];
  }, [records, activeId]);

  useEffect(() => {
    if (activeRecord && activeRecord.id !== activeId) {
      setActiveId(activeRecord.id);
    }
  }, [activeRecord, activeId]);

  useEffect(() => {
    if (!activeRecord) return;
    setTitle(activeRecord.payload.title);
    setContent(activeRecord.payload.content);
  }, [activeRecord?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const scheduleSave = (id: string, nextTitle: string, nextContent: string) => {
    setSaveState('saving');
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      await updateRecord(id, {title: nextTitle, content: nextContent});
      setSaveState('saved');
    }, 300);
  };

  const handleCreateTab = async () => {
    const id = await addRecord({
      title: `Catatan ${records.length + 1}`,
      content: '',
      mode: 'markdown',
    });
    setActiveId(id);
    setPreviewMode(false);
    toast.success('Tab catatan baru dibuat');
  };

  const handleDeleteTab = async (id: string) => {
    if (records.length <= 1) {
      toast.error('Sisakan minimal 1 tab catatan');
      return;
    }
    await deleteRecord(id);
    const next = records.find((r) => r.id !== id);
    if (next) setActiveId(next.id);
    toast.success('Tab catatan dihapus');
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-5">
      <ToolHeader
        tool={tool}
        actions={
          <Button variant="outline" size="sm" onClick={handleCreateTab} className="min-h-[40px]">
            <Plus className="w-4 h-4" />
            <span>Tab Baru</span>
          </Button>
        }
      />

      {/* Multi-tab bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {records.map((rec) => {
          const isCurrent = activeRecord?.id === rec.id;
          return (
            <div
              key={rec.id}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 min-h-[38px] text-xs font-medium shrink-0 transition-colors ${
                isCurrent
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(rec.id)}
                className="max-w-[140px] truncate py-1"
              >
                {rec.payload.title || 'Tanpa Judul'}
              </button>
              {records.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDeleteTab(rec.id)}
                  aria-label="Hapus tab"
                  className="opacity-60 hover:opacity-100"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Editor Card */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Input
            value={title}
            onChange={(e) => {
              const v = e.target.value;
              setTitle(v);
              if (activeRecord) scheduleSave(activeRecord.id, v, content);
            }}
            placeholder="Judul catatan..."
            className="sm:max-w-xs font-semibold"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewMode((p) => !p)}
            >
              {previewMode ? (
                <>
                  <PenLine className="w-3.5 h-3.5" />
                  <span>Edit Teks</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Markdown</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadText(content, `${(title || 'scratchpad').toLowerCase().replace(/\s+/g, '-')}.md`)
              }
              disabled={!content}
            >
              <Download className="w-3.5 h-3.5" />
              <span>.md</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadText(content, `${(title || 'scratchpad').toLowerCase().replace(/\s+/g, '-')}.txt`)
              }
              disabled={!content}
            >
              <Download className="w-3.5 h-3.5" />
              <span>.txt</span>
            </Button>
            <CopyButton text={content} label="Salin Teks" variant="primary" />
          </div>
        </div>

        {previewMode ? (
          <div className="min-h-[340px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-5 text-sm text-zinc-800 dark:text-zinc-200 space-y-1">
            {content.trim() ? (
              renderSafeMarkdown(content)
            ) : (
              <p className="text-zinc-400">Catatan masih kosong.</p>
            )}
          </div>
        ) : (
          <Textarea
            rows={15}
            value={content}
            onChange={(e) => {
              const v = e.target.value;
              setContent(v);
              if (activeRecord) scheduleSave(activeRecord.id, title, v);
            }}
            placeholder="Tulis catatan, draf pesan, atau angka cepat di sini..."
            className="font-mono text-sm leading-relaxed"
          />
        )}

        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
          <span>
            {wordCount} kata · {content.length} karakter
          </span>
          <span>{saveState === 'saving' ? 'Menyimpan...' : 'Tersimpan otomatis'}</span>
        </div>
      </Card>
    </div>
  );
}
