import {useMemo, useState} from 'react';
import {diffLines} from 'diff';
import {AlertCircle, CheckCircle2, Download} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Label, Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton, SegmentedTabs} from '../../components/ui/Primitives';
import {downloadCSV, jsonArrayToCSV} from '../../lib/exportUtils';

function parseJsonWithLineInfo(raw: string): {
  valid: boolean;
  parsed: unknown;
  errorMessage: string | null;
  errorLine: number | null;
} {
  if (!raw.trim()) {
    return {valid: false, parsed: null, errorMessage: null, errorLine: null};
  }
  try {
    const parsed = JSON.parse(raw);
    return {valid: true, parsed, errorMessage: null, errorLine: null};
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'JSON tidak valid';
    let errorLine: number | null = null;
    const posMatch = msg.match(/position\s+(\d+)/i);
    if (posMatch) {
      const pos = Number(posMatch[1]);
      errorLine = raw.slice(0, pos).split('\n').length;
    } else {
      const lineMatch = msg.match(/line\s+(\d+)/i);
      if (lineMatch) errorLine = Number(lineMatch[1]);
    }
    return {valid: false, parsed: null, errorMessage: msg, errorLine};
  }
}

export default function DiffJsonTool() {
  const tool = TOOL_MAP['diff-json'];
  const [activeTab, setActiveTab] = useState<'diff' | 'json'>('diff');

  const [originalText, setOriginalText] = useState(
    'Harga Kopi Susu: Rp 18.000\nUkuran: 250ml\nStatus: Tersedia\nTopping: Gula Aren',
  );
  const [modifiedText, setModifiedText] = useState(
    'Harga Kopi Susu: Rp 20.000\nUkuran: 250ml\nStatus: Tersedia\nTopping: Gula Aren Organik\nPromo: Beli 2 Gratis 1',
  );

  const [jsonInput, setJsonInput] = useState(
    '[{"produk":"Kopi Susu","harga":20000,"stok":15},{"produk":"Matcha Latte","harga":24000,"stok":8}]',
  );

  const diffParts = useMemo(
    () => diffLines(originalText, modifiedText),
    [originalText, modifiedText],
  );

  const diffStats = useMemo(() => {
    let added = 0;
    let removed = 0;
    diffParts.forEach((p) => {
      const lines = p.value.replace(/\n$/, '').split('\n').length;
      if (p.added) added += lines;
      if (p.removed) removed += lines;
    });
    return {added, removed};
  }, [diffParts]);

  const jsonCheck = useMemo(() => parseJsonWithLineInfo(jsonInput), [jsonInput]);

  const handleFormat = (spaces: number) => {
    if (!jsonCheck.valid) {
      toast.error('Perbaiki kesalahan sintaks JSON terlebih dahulu');
      return;
    }
    setJsonInput(JSON.stringify(jsonCheck.parsed, null, spaces));
    toast.success(spaces === 0 ? 'JSON berhasil di-minify' : `JSON dirapikan (${spaces} spasi)`);
  };

  const handleExportCsv = () => {
    if (!jsonCheck.valid) {
      toast.error('JSON belum valid untuk diekspor ke CSV');
      return;
    }
    const {headers, rows} = jsonArrayToCSV(jsonCheck.parsed);
    if (headers.length === 0) {
      toast.error('Data JSON kosong');
      return;
    }
    downloadCSV(headers, rows, 'json-export.csv');
    toast.success('File CSV berhasil diunduh');
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {value: 'diff', label: 'Text Diff Checker'},
          {value: 'json', label: 'JSON Formatter & CSV'},
        ]}
      />

      {activeTab === 'diff' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4">
              <Label htmlFor="diff-orig">Teks Original</Label>
              <Textarea
                id="diff-orig"
                rows={8}
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                className="font-mono text-xs leading-relaxed"
              />
            </Card>
            <Card className="p-4">
              <Label htmlFor="diff-mod">Teks Baru</Label>
              <Textarea
                id="diff-mod"
                rows={8}
                value={modifiedText}
                onChange={(e) => setModifiedText(e.target.value)}
                className="font-mono text-xs leading-relaxed"
              />
            </Card>
          </div>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Hasil Perbandingan Baris
              </h2>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <span className="text-emerald-600 dark:text-emerald-400">
                  +{diffStats.added} ditambah
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  -{diffStats.removed} dihapus
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto bg-zinc-50 dark:bg-zinc-950 font-mono text-xs leading-6">
              {diffParts.map((part, idx) => {
                const lines = part.value.replace(/\n$/, '').split('\n');
                return lines.map((line, lIdx) => (
                  <div
                    key={`${idx}-${lIdx}`}
                    className={`px-3.5 py-0.5 whitespace-pre-wrap break-all ${
                      part.added
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : part.removed
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 line-through'
                          : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <span className="inline-block w-5 select-none opacity-60">
                      {part.added ? '+' : part.removed ? '-' : ' '}
                    </span>
                    {line}
                  </div>
                ));
              })}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => handleFormat(2)}>
                Beautify (2 spasi)
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleFormat(4)}>
                Beautify (4 spasi)
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleFormat(0)}>
                Minify
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportCsv}>
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </Button>
            </div>
            <CopyButton text={jsonInput} label="Salin JSON" variant="primary" />
          </div>

          <Textarea
            rows={14}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder='{"nama": "contoh", "aktif": true}'
            className="font-mono text-xs leading-relaxed"
          />

          {jsonInput.trim() && (
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                jsonCheck.valid
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              {jsonCheck.valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>JSON Valid · Siap diformat atau diekspor ke CSV.</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-mono">
                    {jsonCheck.errorLine ? `Baris ${jsonCheck.errorLine}: ` : ''}
                    {jsonCheck.errorMessage}
                  </span>
                </>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
