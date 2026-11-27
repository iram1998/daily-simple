import {useRef, useState} from 'react';
import imageCompression from 'browser-image-compression';
import {Download, FileImage, Trash2, UploadCloud} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Input, Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState} from '../../components/ui/Primitives';
import {downloadBlob} from '../../lib/exportUtils';
import {formatBytes} from '../../lib/utils';

type OutputMime = 'image/jpeg' | 'image/webp' | 'image/png';

interface CompressedItem {
  id: string;
  originalName: string;
  originalSize: number;
  compressedSize: number;
  compressedBlob: Blob;
  outputName: string;
  previewUrl: string;
  width: number;
  height: number;
}

const MIME_EXT: Record<OutputMime, string> = {
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/png': 'png',
};

function getImageDimensions(blob: Blob): Promise<{width: number; height: number}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({width: img.naturalWidth, height: img.naturalHeight});
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({width: 0, height: 0});
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export default function ImageCompressorTool() {
  const tool = TOOL_MAP['image-compressor'];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [quality, setQuality] = useState(80);
  const [maxDimension, setMaxDimension] = useState('1920');
  const [maxSizeMB, setMaxSizeMB] = useState('1');
  const [outputMime, setOutputMime] = useState<OutputMime>('image/webp');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<CompressedItem[]>([]);

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      toast.error('Pilih minimal 1 file gambar (JPG, PNG, WebP)');
      return;
    }

    setIsProcessing(true);
    try {
      const maxWidthOrHeight = Math.max(100, parseInt(maxDimension, 10) || 1920);
      const targetMB = Math.max(0.05, parseFloat(maxSizeMB) || 1);
      const newItems: CompressedItem[] = [];

      for (const file of files) {
        const compressed = await imageCompression(file, {
          maxSizeMB: targetMB,
          maxWidthOrHeight,
          initialQuality: quality / 100,
          fileType: outputMime,
          useWebWorker: false,
        });
        const dims = await getImageDimensions(compressed);
        const baseName = file.name.replace(/\.[^.]+$/, '');
        const outputName = `${baseName}-compressed.${MIME_EXT[outputMime]}`;
        const previewUrl = URL.createObjectURL(compressed);

        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          originalName: file.name,
          originalSize: file.size,
          compressedSize: compressed.size,
          compressedBlob: compressed,
          outputName,
          previewUrl,
          width: dims.width,
          height: dims.height,
        });
      }

      setResults((prev) => [...newItems, ...prev]);
      toast.success(`${newItems.length} gambar berhasil dikompres di browser`);
    } catch {
      toast.error('Gagal mengompres gambar. Coba sesuaikan pengaturan ukuran.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadAll = () => {
    results.forEach((item, index) => {
      setTimeout(() => downloadBlob(item.compressedBlob, item.outputName), index * 180);
    });
    toast.success(`Mengunduh ${results.length} gambar terkompresi`);
  };

  const handleRemove = (id: string) => {
    setResults((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((r) => r.id !== id);
    });
  };

  const handleClear = () => {
    results.forEach((r) => URL.revokeObjectURL(r.previewUrl));
    setResults([]);
  };

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Settings & Dropzone */}
        <Card className="lg:col-span-5 p-5 space-y-5">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1.5">
                <Label className="mb-0">Kualitas Output</Label>
                <span className="text-xs font-mono tabular-nums font-semibold accent-text">
                  {quality}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="img-max-dim">Maks Lebar/Tinggi (px)</Label>
                <Input
                  id="img-max-dim"
                  type="number"
                  min={100}
                  value={maxDimension}
                  onChange={(e) => setMaxDimension(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <Label htmlFor="img-max-mb">Target Maks (MB)</Label>
                <Input
                  id="img-max-mb"
                  type="number"
                  step="0.1"
                  min={0.05}
                  value={maxSizeMB}
                  onChange={(e) => setMaxSizeMB(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="img-format">Format Output</Label>
              <Select
                id="img-format"
                value={outputMime}
                onChange={(e) => setOutputMime(e.target.value as OutputMime)}
              >
                <option value="image/webp">WebP (Paling Hemat)</option>
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/png">PNG (Transparan)</option>
              </Select>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && processFiles(e.target.files)}
          />

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            className="rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 accent-hover-border p-8 text-center transition-colors cursor-pointer"
          >
            <UploadCloud className="w-8 h-8 text-zinc-400 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {isProcessing ? 'Memproses kompresi gambar...' : 'Tarik & lepas gambar atau klik untuk unggah'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Mendukung multi-upload · 100% diproses lokal di perangkat Anda
            </p>
          </div>
        </Card>

        {/* Comparison Table */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Hasil Kompresi ({results.length})
            </h2>
            {results.length > 0 && (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleClear} className="text-rose-500">
                  Hapus Semua
                </Button>
                <Button variant="primary" size="sm" onClick={handleDownloadAll}>
                  <Download className="w-4 h-4" />
                  <span>Unduh Semua</span>
                </Button>
              </div>
            )}
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={FileImage}
              title="Belum ada gambar dikompresi"
              description="Unggah satu atau beberapa gambar di panel kiri untuk melihat perbandingan ukuran dan persentase efisiensi."
            />
          ) : (
            <div className="space-y-3">
              {results.map((item) => {
                const savedBytes = item.originalSize - item.compressedSize;
                const savedPct = item.originalSize > 0 ? (savedBytes / item.originalSize) * 100 : 0;

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.previewUrl}
                        alt={item.originalName}
                        className="w-12 h-12 rounded-lg object-cover border border-zinc-200 dark:border-zinc-800 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {item.outputName}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                          {formatBytes(item.originalSize)} →{' '}
                          <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                            {formatBytes(item.compressedSize)}
                          </span>{' '}
                          ·{' '}
                          <span
                            className={
                              savedPct >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-500'
                            }
                          >
                            {savedPct >= 0 ? `Hemat ${savedPct.toFixed(1)}%` : `+${Math.abs(savedPct).toFixed(1)}%`}
                          </span>
                          {item.width > 0 && ` · ${item.width}×${item.height}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadBlob(item.compressedBlob, item.outputName)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Unduh</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemove(item.id)}
                        aria-label="Hapus item"
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
