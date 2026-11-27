import {useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AnimatePresence} from 'motion/react';
import {
  AppWindow,
  FolderOpen,
  Grid2x2,
  Layers,
  Search,
  Star,
  X,
} from 'lucide-react';
import {toast} from 'sonner';
import {CATEGORY_MAP, TOOL_CATEGORIES} from '../../core/categories';
import {TOOL_MAP, TOOL_REGISTRY} from '../../core/registry';
import {useAppStore} from '../../core/store';
import type {ToolCategoryId, ToolDefinition} from '../../core/types';
import {cn} from '../../lib/utils';
import {Input} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {EmptyState, SegmentedTabs} from '../../components/ui/Primitives';
import {DesktopWindow, type OpenWindowState} from '../components/desktop/DesktopWindow';
import {DesktopDock} from '../components/desktop/DesktopDock';

type DesktopViewMode = 'icons' | 'folders';

export function DesktopPage() {
  const navigate = useNavigate();
  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId | 'all'>('all');
  const [viewMode, setViewMode] = useState<DesktopViewMode>('icons');
  const [openFolderId, setOpenFolderId] = useState<ToolCategoryId | null>(null);

  // Window manager state
  const [openWindows, setOpenWindows] = useState<OpenWindowState[]>([]);
  const [zCounter, setZCounter] = useState(20);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_REGISTRY.filter((tool) => {
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) return false;
      if (!q) return true;
      const cat = CATEGORY_MAP[tool.category];
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.shortName.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        cat.label.toLowerCase().includes(q) ||
        tool.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [query, selectedCategory]);

  const launchOrFocusTool = (toolId: string) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setActiveWindowId(toolId);

    setOpenWindows((prev) => {
      const exists = prev.find((w) => w.toolId === toolId);
      if (exists) {
        return prev.map((w) =>
          w.toolId === toolId ? {...w, minimized: false, zIndex: nextZ} : w,
        );
      }
      return [
        ...prev,
        {
          toolId,
          minimized: false,
          maximized: false,
          zIndex: nextZ,
          offsetIndex: prev.length,
        },
      ];
    });
  };

  const focusWindow = (toolId: string) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setActiveWindowId(toolId);
    setOpenWindows((prev) =>
      prev.map((w) => (w.toolId === toolId ? {...w, zIndex: nextZ} : w)),
    );
  };

  const closeWindow = (toolId: string) => {
    setOpenWindows((prev) => prev.filter((w) => w.toolId !== toolId));
    if (activeWindowId === toolId) {
      setActiveWindowId(null);
    }
  };

  const minimizeWindow = (toolId: string) => {
    setOpenWindows((prev) =>
      prev.map((w) => (w.toolId === toolId ? {...w, minimized: true} : w)),
    );
    if (activeWindowId === toolId) {
      setActiveWindowId(null);
    }
  };

  const toggleMaximizeWindow = (toolId: string) => {
    const nextZ = zCounter + 1;
    setZCounter(nextZ);
    setActiveWindowId(toolId);
    setOpenWindows((prev) =>
      prev.map((w) =>
        w.toolId === toolId ? {...w, maximized: !w.maximized, zIndex: nextZ} : w,
      ),
    );
  };

  const closeAllWindows = () => {
    setOpenWindows([]);
    setActiveWindowId(null);
  };

  const renderAppTile = (tool: ToolDefinition) => {
    const Icon = tool.icon;
    const cat = CATEGORY_MAP[tool.category];
    const isPinned = pinnedToolIds.includes(tool.id);
    const isRunning = openWindows.some((w) => w.toolId === tool.id);

    return (
      <div
        key={tool.id}
        className="group relative flex flex-col items-center p-3 rounded-2xl border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 hover:bg-white/80 dark:hover:bg-zinc-900/75 transition-all duration-150"
      >
        {/* Hover quick pin toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePinTool(tool.id);
            toast.success(
              isPinned
                ? `${tool.shortName} dilepas dari Dock & Home`
                : `${tool.shortName} disematkan ke Dock & Home`,
            );
          }}
          aria-label={isPinned ? `Lepas sematan ${tool.name}` : `Sematkan ${tool.name}`}
          className={cn(
            'absolute top-2 right-2 w-7 h-7 rounded-lg flex items-center justify-center transition-opacity',
            isPinned
              ? 'opacity-100 text-amber-500'
              : 'opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200',
          )}
        >
          <Star className={cn('w-3.5 h-3.5', isPinned && 'fill-current')} />
        </button>

        {/* Main App Squircle Trigger */}
        <button
          type="button"
          onClick={() => launchOrFocusTool(tool.id)}
          onDoubleClick={() => navigate(tool.path)}
          className="flex flex-col items-center text-center w-full focus:outline-none"
        >
          <div
            className={cn(
              'w-16 h-16 rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center transition-transform duration-150 group-hover:scale-105 group-active:scale-95',
              cat.accentClass,
            )}
          >
            <Icon className="w-7 h-7" />
          </div>

          <span className="mt-2.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 line-clamp-1 max-w-[110px]">
            {tool.shortName}
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
            {isRunning ? 'Terbuka' : cat.shortLabel}
          </span>
        </button>
      </div>
    );
  };

  const activeFolderMeta = openFolderId ? CATEGORY_MAP[openFolderId] : null;
  const activeFolderTools = openFolderId
    ? TOOL_REGISTRY.filter((t) => t.category === openFolderId)
    : [];

  return (
    <div className="relative min-h-[calc(100vh-104px)]">
      {/* Desktop Canvas Background Layer */}
      <div
        className="rounded-3xl border border-zinc-200/90 dark:border-zinc-800/80 bg-zinc-100/50 dark:bg-zinc-900/35 p-5 sm:p-6 min-h-[calc(100vh-152px)] relative overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(113,113,122,0.16) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Top Desktop Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Desktop Workspace · {TOOL_REGISTRY.length} Aplikasi · Klik ikon untuk membuka jendela
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
              Semua Aplikasi
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim()) setViewMode('icons');
                }}
                placeholder="Cari aplikasi..."
                className="pl-9 min-h-[38px] text-xs"
              />
            </div>

            <SegmentedTabs
              value={viewMode}
              onChange={(m) => {
                setViewMode(m);
                setOpenFolderId(null);
              }}
              options={[
                {value: 'icons', label: 'Semua Ikon'},
                {value: 'folders', label: 'Folder Kategori'},
              ]}
            />

            {openWindows.length > 0 && (
              <Button variant="outline" size="sm" onClick={closeAllWindows}>
                <X className="w-3.5 h-3.5" />
                <span>Tutup {openWindows.length} Jendela</span>
              </Button>
            )}
          </div>
        </div>

        {/* Category Filter Strip (when in icons mode) */}
        {viewMode === 'icons' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors',
                selectedCategory === 'all'
                  ? 'accent-bg text-white border-transparent'
                  : 'border-zinc-200 bg-white/80 text-zinc-600 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300',
              )}
            >
              Semua ({TOOL_REGISTRY.length})
            </button>
            {TOOL_CATEGORIES.map((cat) => {
              const count = TOOL_REGISTRY.filter((t) => t.category === cat.id).length;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors',
                    active
                      ? 'accent-bg text-white border-transparent'
                      : 'border-zinc-200 bg-white/80 text-zinc-600 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300',
                  )}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Icons Mode vs Folder Mode */}
        {viewMode === 'icons' ? (
          filteredTools.length === 0 ? (
            <EmptyState
              icon={Grid2x2}
              title="Aplikasi tidak ditemukan"
              description="Coba kata kunci lain atau pilih kategori Semua untuk menampilkan seluruh aplikasi desktop."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                  }}
                >
                  Tampilkan Semua
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-6 xl:grid-cols-8 gap-2 sm:gap-3">
              {filteredTools.map(renderAppTile)}
            </div>
          )
        ) : (
          <div className="space-y-6">
            {/* Desktop Category Folders */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {TOOL_CATEGORIES.map((cat) => {
                const toolsInCat = TOOL_REGISTRY.filter((t) => t.category === cat.id);
                const isSelected = openFolderId === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setOpenFolderId(isSelected ? null : cat.id)}
                    className={cn(
                      'group flex flex-col items-center p-4 rounded-2xl border transition-all text-center',
                      isSelected
                        ? 'border-zinc-400 dark:border-zinc-600 bg-white dark:bg-zinc-900'
                        : 'border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/60 hover:bg-white dark:hover:bg-zinc-900',
                    )}
                  >
                    {/* 2x2 Mini App Icons inside Folder */}
                    <div className="w-20 h-20 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 p-2 grid grid-cols-2 gap-1.5 group-hover:scale-105 transition-transform">
                      {toolsInCat.slice(0, 4).map((t) => {
                        const TIcon = t.icon;
                        return (
                          <div
                            key={t.id}
                            className={cn(
                              'rounded-lg flex items-center justify-center',
                              cat.accentClass,
                            )}
                          >
                            <TIcon className="w-3.5 h-3.5" />
                          </div>
                        );
                      })}
                    </div>

                    <span className="mt-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {cat.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-zinc-500 mt-0.5">
                      {toolsInCat.length} aplikasi
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Expanded Folder Contents */}
            {activeFolderMeta && (
              <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md p-5">
                <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <FolderOpen className={cn('w-4 h-4', activeFolderMeta.iconColorClass)} />
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {activeFolderMeta.label}
                      </h2>
                      <p className="text-xs text-zinc-500">{activeFolderMeta.description}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setOpenFolderId(null)} aria-label="Tutup folder">
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3">
                  {activeFolderTools.map(renderAppTile)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Active Window Layer */}
        <AnimatePresence>
          {openWindows.map((win) => {
            const tool = TOOL_MAP[win.toolId];
            if (!tool) return null;
            return (
              <DesktopWindow
                key={win.toolId}
                tool={tool}
                windowState={win}
                isFocused={activeWindowId === win.toolId}
                onFocus={() => focusWindow(win.toolId)}
                onClose={() => closeWindow(win.toolId)}
                onMinimize={() => minimizeWindow(win.toolId)}
                onToggleMaximize={() => toggleMaximizeWindow(win.toolId)}
              />
            );
          })}
        </AnimatePresence>

        {/* Quiet status hint bar inside desktop canvas bottom */}
        <div className="mt-10 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-2">
            <AppWindow className="w-3.5 h-3.5" />
            <span>Klik 1x untuk membuka jendela aplikasi · Klik 2x untuk mode layar penuh</span>
          </span>
          <span className="flex items-center gap-1.5 font-mono tabular-nums">
            <Layers className="w-3.5 h-3.5" />
            <span>{openWindows.length} jendela aktif</span>
          </span>
        </div>
      </div>

      {/* Floating Desktop Dock */}
      <DesktopDock
        pinnedToolIds={pinnedToolIds}
        openWindows={openWindows}
        activeWindowId={activeWindowId}
        onLaunchOrFocus={launchOrFocusTool}
      />
    </div>
  );
}
