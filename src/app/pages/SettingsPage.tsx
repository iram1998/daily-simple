import {useEffect, useRef, useState} from 'react';
import {
  Check,
  Database,
  Download,
  HardDrive,
  Moon,
  Palette,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {toast} from 'sonner';
import {
  exportDatabaseToJSON,
  getDatabaseStats,
  importDatabaseFromJSON,
  resetAllLocalData,
} from '../../core/db';
import {useAppStore} from '../../core/store';
import type {AccentColor} from '../../core/types';
import {downloadJSON} from '../../lib/exportUtils';
import {cn, formatBytes, getLocalDateString} from '../../lib/utils';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '../../components/ui/Card';
import {Button} from '../../components/ui/Button';
import {Input, Label} from '../../components/ui/FormControls';
import {ModalDialog, SegmentedTabs, Switch} from '../../components/ui/Primitives';
import {PWAInstallButton} from '../components/PWAInstallButton';

const ACCENT_OPTIONS: Array<{id: AccentColor; label: string; swatch: string}> = [
  {id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-500'},
  {id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-500'},
  {id: 'amber', label: 'Amber', swatch: 'bg-amber-500'},
  {id: 'rose', label: 'Rose', swatch: 'bg-rose-500'},
];

export function SettingsPage() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const accent = useAppStore((s) => s.accent);
  const setAccent = useAppStore((s) => s.setAccent);
  const resetPreferences = useAppStore((s) => s.resetPreferences);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [stats, setStats] = useState<{
    activeRecords: number;
    totalRecords: number;
    preferencesCount: number;
    estimatedBytes: number;
    quotaBytes: number | null;
  } | null>(null);

  const loadStats = async () => {
    const s = await getDatabaseStats();
    setStats(s);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleExport = async () => {
    try {
      const payload = await exportDatabaseToJSON();
      downloadJSON(payload, `daily-toolbox-backup-${getLocalDateString()}.json`);
      toast.success(`Backup berhasil diunduh (${payload.toolRecords.length} data)`);
    } catch {
      toast.error('Gagal mengekspor data lokal');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importDatabaseFromJSON(parsed, importMode);
      await loadStats();
      toast.success(
        `Restore (${importMode === 'merge' ? 'Gabung' : 'Timpa'}) berhasil: ${res.importedRecords} record dipulihkan`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'File backup JSON tidak valid');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetAll = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') return;
    try {
      await resetAllLocalData();
      resetPreferences();
      await loadStats();
      setResetConfirmText('');
      setResetModalOpen(false);
      toast.success('Seluruh data lokal berhasil direset');
    } catch {
      toast.error('Gagal mereset data lokal');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Preferensi Aplikasi · Local-First IndexedDB
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Pengaturan & Data
        </h1>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-4 h-4 accent-text" />
            <span>Tampilan & Tema</span>
          </CardTitle>
          <CardDescription>
            Sesuaikan mode warna dan warna aksen utama yang tersimpan otomatis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-4 py-2 border-b border-zinc-100 dark:border-zinc-800/80">
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-zinc-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Dark Mode
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Mode gelap default ala Linear & Raycast yang nyaman untuk mata
                </p>
              </div>
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
              label="Aktifkan Dark Mode"
            />
          </div>

          <div>
            <Label>Warna Aksen Utama</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = accent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAccent(opt.id);
                      toast.success(`Warna aksen diubah ke ${opt.label}`);
                    }}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3.5 min-h-[44px] text-sm font-medium transition-colors',
                      active
                        ? 'border-zinc-900 bg-zinc-100 text-zinc-900 dark:border-zinc-200 dark:bg-zinc-800 dark:text-zinc-100'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/60',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={cn('w-3.5 h-3.5 rounded-full', opt.swatch)} />
                      <span>{opt.label}</span>
                    </span>
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-4 h-4 accent-text" />
            <span>Backup & Restore Global (JSON)</span>
          </CardTitle>
          <CardDescription>
            Ekspor seluruh data dari semua 10 alat stateful ke 1 file JSON atau pulihkan kembali kapan saja.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Export Semua Data (.json)
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Mencakup seluruh catatan cashflow, HPP, scratchpad, checklist, invoice, snippet, dan link vault.
              </p>
            </div>
            <Button variant="primary" size="md" onClick={handleExport}>
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Import / Restore Backup (.json)
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Pilih mode Gabung (pertahankan data terbaru) atau Timpa (ganti seluruh database lokal).
                </p>
              </div>
              <SegmentedTabs
                value={importMode}
                onChange={setImportMode}
                options={[
                  {value: 'merge', label: 'Mode Merge'},
                  {value: 'replace', label: 'Mode Replace'},
                ]}
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <Button
              variant="outline"
              size="md"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              <span>Pilih File Backup JSON</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PWA & IndexedDB Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 accent-text" />
            <span>Status Penyimpanan & PWA</span>
          </CardTitle>
          <CardDescription>
            Informasi penggunaan database lokal DailyToolboxDB (IndexedDB) dan instalasi PWA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Record Aktif</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                {stats ? stats.activeRecords : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Estimasi Ukuran</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                {stats ? formatBytes(stats.estimatedBytes) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Versi Aplikasi</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
                1.0.0
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Database Engine</p>
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5">
                IndexedDB Aktif
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <PWAInstallButton compact />
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-rose-500/30 dark:border-rose-500/25">
        <CardHeader>
          <CardTitle className="text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <span>Reset Data Lokal</span>
          </CardTitle>
          <CardDescription>
            Hapus permanen seluruh data di IndexedDB dan kembalikan preferensi ke pengaturan awal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="danger" size="md" onClick={() => setResetModalOpen(true)}>
            <Trash2 className="w-4 h-4" />
            <span>Reset Semua Data Lokal</span>
          </Button>
        </CardContent>
      </Card>

      <ModalDialog
        open={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false);
          setResetConfirmText('');
        }}
        title="Konfirmasi Reset Semua Data"
        description="Tindakan ini tidak dapat dibatalkan. Pastikan Anda sudah mengunduh Backup JSON sebelum melanjutkan."
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="reset-confirm-input">
              Ketik <span className="font-mono font-bold text-rose-500">RESET</span> untuk mengonfirmasi:
            </Label>
            <Input
              id="reset-confirm-input"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="RESET"
              className="font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setResetModalOpen(false);
                setResetConfirmText('');
              }}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              disabled={resetConfirmText.trim().toUpperCase() !== 'RESET'}
              onClick={handleResetAll}
            >
              Hapus Semua Data
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
