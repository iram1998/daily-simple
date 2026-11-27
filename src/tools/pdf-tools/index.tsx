import {useRef, useState} from 'react';
import {PDFDocument} from 'pdf-lib';
import {ArrowDown, ArrowUp, Download, Files, ImagePlus, Trash2, UploadCloud} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {ToolHeader} from '../../app/components/ToolHeader';
import {Card} from '../../components/ui/Card';
import {Label, Select} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState, SegmentedTabs} from '../../components/ui/Primitives';
import {downloadBlob} from '../../lib/exportUtils';
import {formatBytes} from '../../lib/utils';

interface ImageEntry {
  id: string;
  file: File;
  previewUrl: string;
}

interface PdfEntry {
  id: string;
  file: File;
  pageCount: number;
}

async function fileToPngBytes(file: File): Promise<{bytes: Uint8Array; isJpg: boolean}> {
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
    return {bytes: new Uint8Array(await file.arrayBuffer()), isJpg: true};
  }
  if (file.type === 'image/png') {
    return {bytes: new Uint8Array(await file.arrayBuffer()), isJpg: false};
  }
  // Convert WebP or other formats to PNG via Canvas
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia');
  ctx.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Gagal mengonversi gambar');
  return {bytes: new Uint8Array(await blob.arrayBuffer()), isJpg: false};
}

export default function PdfToolsModule() {
  const tool = TOOL_MAP['pdf-tools'];
  const [activeTab, setActiveTab] = useState<'img2pdf' | 'merge'>('img2pdf');

  // Image to PDF state
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<ImageEntry[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [buildingImgPdf, setBuildingImgPdf] = useState(false);

  // PDF Merger state
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [pdfs, setPdfs] = useState<PdfEntry[]>([]);
  const [mergingPdfs, setMergingPdfs] = useState(false);

  const handleAddImages = (files: FileList | File[]) => {
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;
    const entries: ImageEntry[] = valid.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...entries]);
    if (imgInputRef.current) imgInputRef.current.value = '';
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleCreateImgPdf = async () => {
    if (images.length === 0) return;
    setBuildingImgPdf(true);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const entry of images) {
        const {bytes, isJpg} = await fileToPngBytes(entry.file);
        const embedded = isJpg ? await pdfDoc.embedJpg(bytes) : await pdfDoc.embedPng(bytes);
        const imgW = embedded.width;
        const imgH = embedded.height;

        if (pageSize === 'fit') {
          const page = pdfDoc.addPage([imgW, imgH]);
          page.drawImage(embedded, {x: 0, y: 0, width: imgW, height: imgH});
        } else {
          const a4W = orientation === 'portrait' ? 595.28 : 841.89;
          const a4H = orientation === 'portrait' ? 841.89 : 595.28;
          const margin = 28;
          const maxW = a4W - margin * 2;
          const maxH = a4H - margin * 2;
          const scale = Math.min(maxW / imgW, maxH / imgH);
          const drawW = imgW * scale;
          const drawH = imgH * scale;
          const page = pdfDoc.addPage([a4W, a4H]);
          page.drawImage(embedded, {
            x: (a4W - drawW) / 2,
            y: (a4H - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
      const pdfBytes = await pdfDoc.save();
      downloadBlob(
        new Blob([new Uint8Array(pdfBytes)], {type: 'application/pdf'}),
        `gambar-ke-pdf-${Date.now()}.pdf`,
      );
      toast.success('File PDF berhasil dibuat dan diunduh');
    } catch {
      toast.error('Gagal membuat PDF dari gambar');
    } finally {
      setBuildingImgPdf(false);
    }
  };

  const handleAddPdfs = async (files: FileList | File[]) => {
    const valid = Array.from(files).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (valid.length === 0) return;

    const entries: PdfEntry[] = [];
    for (const file of valid) {
      try {
        const doc = await PDFDocument.load(await file.arrayBuffer());
        entries.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          pageCount: doc.getPageCount(),
        });
      } catch {
        toast.error(`File "${file.name}" tidak dapat dibaca atau terenkripsi`);
      }
    }
    setPdfs((prev) => [...prev, ...entries]);
    if (pdfInputRef.current) pdfInputRef.current.value = '';
  };

  const movePdf = (index: number, dir: -1 | 1) => {
    setPdfs((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleMergePdfs = async () => {
    if (pdfs.length < 2) {
      toast.error('Tambahkan minimal 2 file PDF untuk digabungkan');
      return;
    }
    setMergingPdfs(true);
    try {
      const merged = await PDFDocument.create();
      for (const entry of pdfs) {
        const src = await PDFDocument.load(await entry.file.arrayBuffer());
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], {type: 'application/pdf'}),
        `merged-${Date.now()}.pdf`,
      );
      toast.success('File PDF berhasil digabungkan dan diunduh');
    } catch {
      toast.error('Gagal menggabungkan file PDF');
    } finally {
      setMergingPdfs(false);
    }
  };

  const totalMergedPages = pdfs.reduce((acc, p) => acc + p.pageCount, 0);

  return (
    <div className="space-y-5">
      <ToolHeader tool={tool} />

      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {value: 'img2pdf', label: 'Image to PDF'},
          {value: 'merge', label: 'PDF Merger'},
        ]}
      />

      {activeTab === 'img2pdf' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-5 space-y-4">
            <div>
              <Label>Ukuran Halaman</Label>
              <Select value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'fit')}>
                <option value="a4">A4 Standar (dengan margin)</option>
                <option value="fit">Fit Sesuai Ukuran Gambar</option>
              </Select>
            </div>
            {pageSize === 'a4' && (
              <div>
                <Label>Orientasi Halaman</Label>
                <Select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                >
                  <option value="portrait">Portrait (Tegak)</option>
                  <option value="landscape">Landscape (Mendatar)</option>
                </Select>
              </div>
            )}

            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && handleAddImages(e.target.files)}
            />

            <Button variant="outline" size="lg" className="w-full" onClick={() => imgInputRef.current?.click()}>
              <ImagePlus className="w-4 h-4" />
              <span>Pilih Gambar</span>
            </Button>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={images.length === 0 || buildingImgPdf}
              onClick={handleCreateImgPdf}
            >
              <Download className="w-4 h-4" />
              <span>{buildingImgPdf ? 'Memproses PDF...' : `Buat PDF (${images.length} hal)`}</span>
            </Button>
          </Card>

          <Card className="lg:col-span-8 p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Susunan Halaman Gambar ({images.length})
            </h2>
            {images.length === 0 ? (
              <EmptyState
                icon={ImagePlus}
                title="Belum ada gambar dipilih"
                description="Unggah beberapa gambar JPG, PNG, atau WebP lalu atur urutannya sebelum dikonversi menjadi PDF."
              />
            ) : (
              <div className="space-y-2.5">
                {images.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono tabular-nums text-zinc-400 w-5">
                        #{idx + 1}
                      </span>
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0 border border-zinc-200 dark:border-zinc-800"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {item.file.name}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-zinc-500">
                          {formatBytes(item.file.size)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                        aria-label="Geser ke atas"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={idx === images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                        aria-label="Geser ke bawah"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeImage(item.id)}
                        aria-label="Hapus gambar"
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-4 p-5 space-y-4">
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && handleAddPdfs(e.target.files)}
            />
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files) handleAddPdfs(e.dataTransfer.files);
              }}
              onClick={() => pdfInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && pdfInputRef.current?.click()}
              className="rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 accent-hover-border p-6 text-center cursor-pointer transition-colors"
            >
              <UploadCloud className="w-7 h-7 text-zinc-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Tambah File PDF
              </p>
              <p className="text-xs text-zinc-500 mt-1">Diproses 100% lokal di memori browser</p>
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              Total: {pdfs.length} file · {totalMergedPages} halaman
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={pdfs.length < 2 || mergingPdfs}
              onClick={handleMergePdfs}
            >
              <Download className="w-4 h-4" />
              <span>{mergingPdfs ? 'Menggabungkan...' : 'Gabung & Unduh PDF'}</span>
            </Button>
          </Card>

          <Card className="lg:col-span-8 p-5">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
              Urutan Dokumen PDF ({pdfs.length})
            </h2>
            {pdfs.length === 0 ? (
              <EmptyState
                icon={Files}
                title="Belum ada file PDF"
                description="Unggah minimal 2 dokumen PDF untuk digabungkan menjadi satu file utuh."
              />
            ) : (
              <div className="space-y-2.5">
                {pdfs.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono tabular-nums text-zinc-400 w-5">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {entry.file.name}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-zinc-500">
                          {entry.pageCount} halaman · {formatBytes(entry.file.size)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => movePdf(idx, -1)}
                        aria-label="Naikkan urutan"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={idx === pdfs.length - 1}
                        onClick={() => movePdf(idx, 1)}
                        aria-label="Turunkan urutan"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setPdfs((prev) => prev.filter((x) => x.id !== entry.id))}
                        aria-label="Hapus PDF"
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
