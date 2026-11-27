import {useMemo, useState} from 'react';
import {Trash2} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Textarea} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {CopyButton} from '../../components/ui/Primitives';

function toTitleCase(str: string): string {
  return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
}

function toSentenceCase(str: string): string {
  return str
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
}

function toCamelCase(str: string): string {
  return str
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word, idx) =>
      idx === 0
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join('');
}

function toKebabCase(str: string): string {
  return str
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join('-')
    .toLowerCase();
}

export default function TextCleanerTool() {
  const tool = TOOL_MAP['text-cleaner'];
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const characters = text.length;
    const charactersNoSpace = text.replace(/\s/g, '').length;
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
    const readMinutes = words / 200;
    const readTimeLabel =
      words === 0
        ? '0 dtk'
        : readMinutes < 1
          ? `${Math.max(1, Math.ceil(readMinutes * 60))} dtk`
          : `${readMinutes.toFixed(1)} mnt`;
    return {characters, charactersNoSpace, words, sentences, paragraphs, readTimeLabel};
  }, [text]);

  const applyTransform = (label: string, fn: (input: string) => string) => {
    if (!text) return;
    setText((prev) => fn(prev));
    toast.success(`Diterapkan: ${label}`);
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      {/* Live Stats Strip */}
      <Card className="p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            {label: 'Karakter', value: stats.characters},
            {label: 'Tanpa Spasi', value: stats.charactersNoSpace},
            {label: 'Kata', value: stats.words},
            {label: 'Kalimat', value: stats.sentences},
            {label: 'Paragraf', value: stats.paragraphs},
            {label: 'Waktu Baca', value: stats.readTimeLabel},
          ].map((item) => (
            <div key={item.label}>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{item.label}</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              applyTransform('Hapus Spasi Ganda', (s) =>
                s
                  .split('\n')
                  .map((line) => line.replace(/[ \t]+/g, ' ').trim())
                  .join('\n'),
              )
            }
          >
            Hapus Spasi Ganda
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              applyTransform('Hapus Baris Kosong', (s) =>
                s
                  .split('\n')
                  .filter((line) => line.trim() !== '')
                  .join('\n'),
              )
            }
          >
            Hapus Baris Kosong
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('UPPERCASE', (s) => s.toUpperCase())}
          >
            UPPERCASE
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('lowercase', (s) => s.toLowerCase())}
          >
            lowercase
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('Title Case', toTitleCase)}
          >
            Title Case
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('Sentence case', toSentenceCase)}
          >
            Sentence case
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('camelCase', toCamelCase)}
          >
            camelCase
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyTransform('kebab-case', toKebabCase)}
          >
            kebab-case
          </Button>
        </div>

        <Textarea
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tempel atau ketik teks di sini untuk dibersihkan, dikonversi format hurufnya, atau dihitung jumlah kata & waktu bacanya..."
          className="font-sans leading-relaxed"
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setText('')}
            disabled={!text}
            className="text-rose-500 hover:text-rose-600"
          >
            <Trash2 className="w-4 h-4" />
            <span>Bersihkan</span>
          </Button>
          <CopyButton text={text} label="Salin Teks" variant="primary" size="md" />
        </div>
      </Card>
    </div>
  );
}
