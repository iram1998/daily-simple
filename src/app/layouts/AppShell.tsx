import {Link, useLocation} from 'react-router-dom';
import {ChevronRight, Monitor, Moon, PanelLeft, Search, Star, Sun} from 'lucide-react';
import {motion} from 'motion/react';
import {toast} from 'sonner';
import {getToolByPath} from '../../core/registry';
import {CATEGORY_MAP} from '../../core/categories';
import {useAppStore} from '../../core/store';
import {cn} from '../../lib/utils';
import {Sidebar} from './Sidebar';
import {BottomNav} from './BottomNav';
import {CommandPalette} from '../components/CommandPalette';
import {OfflineBanner, PWAInstallButton} from '../components/PWAInstallButton';

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard';
  if (pathname === '/desktop') return 'Desktop Mode';
  if (pathname === '/tools') return 'Semua Alat';
  if (pathname === '/pinned') return 'Disematkan';
  if (pathname === '/settings') return 'Pengaturan';
  const tool = getToolByPath(pathname);
  return tool ? tool.name : 'Daily Mini Toolbox';
}

export function AppShell({children}: {children: React.ReactNode}) {
  const location = useLocation();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);

  const isDesktopMode = location.pathname === '/desktop';
  const currentTool = getToolByPath(location.pathname);
  const currentCategory = currentTool ? CATEGORY_MAP[currentTool.category] : null;
  const pageTitle = getPageTitle(location.pathname);
  const isPinned = currentTool ? pinnedToolIds.includes(currentTool.id) : false;

  const handlePinCurrent = () => {
    if (!currentTool) return;
    togglePinTool(currentTool.id);
    toast.success(
      isPinned
        ? `${currentTool.shortName} dilepas dari Home`
        : `${currentTool.shortName} disematkan ke Home`,
    );
  };

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {!isDesktopMode && <Sidebar />}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar (Desktop OS Menu Bar & Hub Compact Topbar) */}
        <header
          className={cn(
            'sticky top-0 z-30 h-14 flex items-center justify-between gap-3 border-b border-zinc-200 bg-white/85 dark:border-zinc-800/80 dark:bg-zinc-950/85 backdrop-blur-md',
            isDesktopMode ? 'px-4 sm:px-6' : 'px-4 lg:px-8',
          )}
        >
          {/* Left: Brand (always visible in Desktop Mode & mobile) + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className={cn(
                'flex items-center gap-2 shrink-0',
                !isDesktopMode && 'lg:hidden',
              )}
              title="Daily Mini Toolbox"
            >
              <img src="/icon.svg" alt="Mini Toolbox" className="w-6 h-6 rounded-md" />
              {isDesktopMode && (
                <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap hidden sm:inline">
                  Mini Toolbox
                </span>
              )}
            </Link>

            {isDesktopMode ? (
              <div className="flex items-center gap-2 min-w-0">
                <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">/</span>
                <span className="text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-300 truncate">
                  Desktop Workspace
                </span>
              </div>
            ) : (
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
                <Link
                  to="/"
                  className="hidden sm:inline text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 whitespace-nowrap"
                >
                  Toolbox
                </Link>
                {currentCategory && (
                  <>
                    <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <Link
                      to={`/tools?category=${currentCategory.id}`}
                      className="hidden md:inline text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 whitespace-nowrap"
                    >
                      {currentCategory.shortLabel}
                    </Link>
                  </>
                )}
                <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {pageTitle}
                </span>
              </nav>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className={cn(!isDesktopMode && 'lg:hidden')}>
              <PWAInstallButton compact />
            </div>

            {/* Workspace Layout Switcher: Mode Sidebar <-> Mode Desktop */}
            <Link
              to={isDesktopMode ? '/' : '/desktop'}
              title={
                isDesktopMode
                  ? 'Beralih ke Tampilan Sidebar & Dashboard'
                  : 'Beralih ke Tampilan Desktop Apps (Tanpa Sidebar)'
              }
              className={cn(
                'min-h-[38px] inline-flex items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
                isDesktopMode
                  ? 'accent-soft-bg accent-text border-transparent hover:opacity-90'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-800',
              )}
            >
              {isDesktopMode ? (
                <>
                  <PanelLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Mode Sidebar</span>
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Mode Desktop</span>
                </>
              )}
            </Link>

            {currentTool && (
              <button
                type="button"
                onClick={handlePinCurrent}
                aria-label={isPinned ? 'Lepas sematan alat' : 'Sematkan alat'}
                className={cn(
                  'min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border transition-colors',
                  isPinned
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                    : 'border-zinc-200 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/70',
                )}
              >
                <Star className={cn('w-4 h-4', isPinned && 'fill-current')} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Cari alat cepat"
              className="min-h-[38px] flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200 transition-colors"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">Cari alat...</span>
              <kbd className="hidden lg:inline-flex items-center rounded border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800/70 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          className={cn(
            'flex-1 w-full',
            isDesktopMode
              ? 'px-3 sm:px-5 py-4 pb-24'
              : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10',
          )}
        >
          <motion.div
            key={location.pathname}
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {!isDesktopMode && <BottomNav />}
      <CommandPalette />
      <OfflineBanner />
    </div>
  );
}
