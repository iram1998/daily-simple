import {useState} from 'react';
import {Download, Share, WifiOff} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../../hooks/usePWAInstall';
import {Button} from '../../components/ui/Button';
import {ModalDialog} from '../../components/ui/Primitives';

export function PWAInstallButton({compact = false}: {compact?: boolean}) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button
        variant="primary"
        size="sm"
        onClick={install}
        className={compact ? 'min-h-[36px] px-3' : 'w-full justify-center'}
      >
        <Download className="w-4 h-4" />
        <span>Install Aplikasi</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowIOSGuide(true)}
          className={compact ? 'min-h-[36px] px-3' : 'w-full justify-center'}
        >
          <Share className="w-4 h-4" />
          <span>Install di iOS</span>
        </Button>

        <ModalDialog
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install ke Layar Utama iPhone / iPad"
          description="Nikmati akses penuh secara offline seperti aplikasi native."
        >
          <ol className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-300 list-decimal pl-5">
            <li>
              Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah navigasi Safari.
            </li>
            <li>
              Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
            </li>
            <li>
              Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
            </li>
          </ol>
          <Button variant="secondary" className="w-full mt-5" onClick={() => setShowIOSGuide(false)}>
            Mengerti
          </Button>
        </ModalDialog>
      </>
    );
  }

  return null;
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Mode Offline — Semua data lokal tetap dapat diakses</span>
    </div>
  );
}
