import {Suspense} from 'react';
import {Link} from 'react-router-dom';
import {ArrowDown, ArrowRight, ArrowUp, Monitor, Search, Star} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP, TOOL_REGISTRY} from '../../core/registry';
import {CATEGORY_MAP} from '../../core/categories';
import {useAppStore} from '../../core/store';
import {WorldClockWidget} from '../components/WorldClockWidget';
import {ToolErrorBoundary} from '../components/ToolErrorBoundary';
import {Card} from '../../components/ui/Card';
import {Button} from '../../components/ui/Button';

function WidgetFallback({span = ''}: {span?: string}) {
  return (
    <div
      className={`rounded-2xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/60 dark:bg-zinc-900/60 h-52 animate-pulse ${span}`}
    />
  );
}

export function DashboardPage() {
  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);
  const movePinnedTool = useAppStore((s) => s.movePinnedTool);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  const cashflowTool = TOOL_MAP['quick-cashflow'];
  const checklistTool = TOOL_MAP['daily-checklist'];
  const scratchpadTool = TOOL_MAP['daily-scratchpad'];

  const pinnedTools = pinnedToolIds
    .map((id) => TOOL_MAP[id])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Personal Hub · {TOOL_REGISTRY.length} Alat Siap Offline
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Daily Mini Toolbox
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCommandPaletteOpen(true)}>
            <Search className="w-4 h-4" />
            <span>Cari Cepat (Ctrl+K)</span>
          </Button>
          <Link to="/desktop">
            <Button variant="outline" size="sm">
              <Monitor className="w-4 h-4" />
              <span>Desktop Apps</span>
            </Button>
          </Link>
          <Link to="/tools">
            <Button variant="primary" size="sm">
              <span>Semua Alat</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Bento Grid Interactive Widgets */}
      <section aria-label="Widget Interaktif">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1x1 World Clock */}
          <WorldClockWidget />

          {/* 1x1 Cashflow Summary Widget */}
          {cashflowTool?.widget && (
            <ToolErrorBoundary toolId="widget-cashflow">
              <Suspense fallback={<WidgetFallback />}>
                <cashflowTool.widget />
              </Suspense>
            </ToolErrorBoundary>
          )}

          {/* 1x1 Daily Checklist Progress Widget */}
          {checklistTool?.widget && (
            <ToolErrorBoundary toolId="widget-checklist">
              <Suspense fallback={<WidgetFallback />}>
                <checklistTool.widget />
              </Suspense>
            </ToolErrorBoundary>
          )}

          {/* Quick Overview Card to balance 4-col top row */}
          <Card className="p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Akses Cepat</p>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                Semua Utilitas dalam 1 Hub
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                Seluruh data tersimpan lokal di IndexedDB perangkat Anda. Tekan{' '}
                <kbd className="font-mono text-[11px] px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  Ctrl+K
                </kbd>{' '}
                atau{' '}
                <kbd className="font-mono text-[11px] px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  /
                </kbd>{' '}
                kapan saja untuk melompat ke alat mana pun.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
              <Link
                to="/tools/wa-sender"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:accent-text py-1.5 transition-colors truncate"
              >
                → Direct WA
              </Link>
              <Link
                to="/tools/qr-generator"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:accent-text py-1.5 transition-colors truncate"
              >
                → QR Generator
              </Link>
              <Link
                to="/tools/hpp-calculator"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:accent-text py-1.5 transition-colors truncate"
              >
                → Hitung HPP
              </Link>
              <Link
                to="/tools/focus-timer"
                className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:accent-text py-1.5 transition-colors truncate"
              >
                → Focus Timer
              </Link>
            </div>
          </Card>

          {/* 2x1 Mini Scratchpad Widget + 2x1 Featured Pinned Spotlight */}
          {scratchpadTool?.widget && (
            <div className="md:col-span-2 lg:col-span-2">
              <ToolErrorBoundary toolId="widget-scratchpad">
                <Suspense fallback={<WidgetFallback />}>
                  <scratchpadTool.widget />
                </Suspense>
              </ToolErrorBoundary>
            </div>
          )}

          {/* 2x1 Quick Category Shortcuts */}
          <Card className="p-5 md:col-span-2 lg:col-span-2 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Jelajah 6 Kategori
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Pilih kategori untuk menyaring katalog alat
                </p>
              </div>
              <Link
                to="/tools"
                className="text-xs font-medium accent-text hover:underline whitespace-nowrap"
              >
                Lihat katalog
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.values(CATEGORY_MAP).map((cat) => {
                const Icon = cat.icon;
                const count = TOOL_REGISTRY.filter((t) => t.category === cat.id).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/tools?category=${cat.id}`}
                    className="group flex items-center gap-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cat.accentClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {cat.shortLabel}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                        {count} alat
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* Pinned Tools Section */}
      <section aria-label="Alat Disematkan" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Alat Disematkan
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Akses instan ke alat yang paling sering Anda gunakan · {pinnedTools.length} tersemat
            </p>
          </div>
          <Link
            to="/pinned"
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Kelola semua
          </Link>
        </div>

        {pinnedTools.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Belum ada alat yang disematkan
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Buka katalog alat dan klik ikon bintang untuk menyematkan alat favorit ke Dashboard.
            </p>
            <Link to="/tools" className="inline-block mt-4">
              <Button variant="outline" size="sm">
                Jelajahi Katalog Alat
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pinnedTools.map((tool, index) => {
              const Icon = tool.icon;
              const cat = CATEGORY_MAP[tool.category];
              return (
                <Card
                  key={tool.id}
                  className="group p-4 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link to={tool.path} className="flex items-start gap-3 min-w-0 flex-1">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.accentClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:accent-text transition-colors truncate">
                          {tool.name}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                          {tool.description}
                        </p>
                      </div>
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/70">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {cat.shortLabel} · {tool.hasPersistence ? 'Simpan Data' : 'Instan'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => movePinnedTool(tool.id, 'up')}
                        aria-label={`Geser ${tool.name} ke atas`}
                        className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === pinnedTools.length - 1}
                        onClick={() => movePinnedTool(tool.id, 'down')}
                        aria-label={`Geser ${tool.name} ke bawah`}
                        className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          togglePinTool(tool.id);
                          toast.success(`${tool.shortName} dilepas dari Home`);
                        }}
                        aria-label={`Lepas sematan ${tool.name}`}
                        className="w-7 h-7 flex items-center justify-center rounded-md text-amber-500 hover:bg-amber-500/10"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
