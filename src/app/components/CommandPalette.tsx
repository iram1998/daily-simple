import {useEffect} from 'react';
import {useNavigate} from 'react-router-dom';
import {Command} from 'cmdk';
import {
  Download,
  Home,
  LayoutGrid,
  Monitor,
  Moon,
  Search,
  Settings,
  Star,
  Sun,
} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_REGISTRY} from '../../core/registry';
import {CATEGORY_MAP} from '../../core/categories';
import {useAppStore} from '../../core/store';
import {exportDatabaseToJSON} from '../../core/db';
import {downloadJSON} from '../../lib/exportUtils';
import {getLocalDateString} from '../../lib/utils';

export function CommandPalette() {
  const navigate = useNavigate();
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
        return;
      }
      if (e.key === '/' && !open) {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);
        if (!isTyping) {
          e.preventDefault();
          setOpen(true);
        }
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const handleSelectRoute = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const handleExportBackup = async () => {
    setOpen(false);
    try {
      const payload = await exportDatabaseToJSON();
      downloadJSON(payload, `daily-toolbox-backup-${getLocalDateString()}.json`);
      toast.success('Backup JSON berhasil diunduh');
    } catch {
      toast.error('Gagal mengekspor backup');
    }
  };

  const handleToggleTheme = () => {
    toggleTheme();
    setOpen(false);
    toast.success(`Tema diganti ke ${theme === 'dark' ? 'Light Mode' : 'Dark Mode'}`);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm pt-[12vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white/95 dark:border-zinc-800 dark:bg-zinc-950/95 backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Pencarian cepat alat" className="w-full">
          <div className="flex items-center gap-3 border-b border-zinc-200 dark:border-zinc-800 px-4">
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <Command.Input
              autoFocus
              placeholder="Cari alat, kategori, atau kata kunci (mis. uang, wa, kompres, pdf)..."
              className="w-full h-13 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
            />
            <kbd className="hidden sm:inline-flex items-center rounded border border-zinc-200 dark:border-zinc-800 px-1.5 py-0.5 text-[11px] font-mono text-zinc-400">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[60vh] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Tidak ada alat yang cocok dengan kata kunci tersebut.
            </Command.Empty>

            <Command.Group
              heading="Aksi Cepat"
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-zinc-500"
            >
              <Command.Item
                value="ganti tema dark light mode"
                onSelect={handleToggleTheme}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                <span>Ganti Tema {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </Command.Item>
              <Command.Item
                value="export backup json unduh data"
                onSelect={handleExportBackup}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <Download className="w-4 h-4 text-emerald-500" />
                <span>Export Backup JSON</span>
              </Command.Item>
              <Command.Item
                value="buka pengaturan settings tema backup"
                onSelect={() => handleSelectRoute('/settings')}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <Settings className="w-4 h-4 text-zinc-400" />
                <span>Buka Pengaturan</span>
              </Command.Item>
              <Command.Item
                value="home dashboard bento utama"
                onSelect={() => handleSelectRoute('/')}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <Home className="w-4 h-4 text-zinc-400" />
                <span>Bento Dashboard</span>
              </Command.Item>
              <Command.Item
                value="desktop apps launcher jendela os semua aplikasi"
                onSelect={() => handleSelectRoute('/desktop')}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <Monitor className="w-4 h-4 text-indigo-400" />
                <span>Desktop Apps (Launcher & Multi-Jendela)</span>
              </Command.Item>
              <Command.Item
                value="katalog semua 24 alat tools"
                onSelect={() => handleSelectRoute('/tools')}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <LayoutGrid className="w-4 h-4 text-zinc-400" />
                <span>Katalog Semua Alat</span>
              </Command.Item>
              <Command.Item
                value="pinned alat favorit disematkan"
                onSelect={() => handleSelectRoute('/pinned')}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-700 dark:text-zinc-200 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
              >
                <Star className="w-4 h-4 text-amber-400" />
                <span>Alat Favorit (Pinned)</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading={`Daftar Alat (${TOOL_REGISTRY.length})`}
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-zinc-500"
            >
              {TOOL_REGISTRY.map((tool) => {
                const Icon = tool.icon;
                const cat = CATEGORY_MAP[tool.category];
                const searchValue = [
                  tool.name,
                  tool.shortName,
                  tool.description,
                  cat.label,
                  ...tool.keywords,
                ].join(' ');

                return (
                  <Command.Item
                    key={tool.id}
                    value={searchValue}
                    onSelect={() => handleSelectRoute(tool.path)}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 cursor-pointer aria-selected:bg-zinc-100 dark:aria-selected:bg-zinc-800/80"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cat.accentClass}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {tool.name}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-400 whitespace-nowrap shrink-0">
                      {cat.shortLabel}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
