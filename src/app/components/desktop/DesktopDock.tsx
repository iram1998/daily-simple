import {Link} from 'react-router-dom';
import {PanelLeft, Settings} from 'lucide-react';
import {CATEGORY_MAP} from '../../../core/categories';
import {TOOL_MAP} from '../../../core/registry';
import type {ToolDefinition} from '../../../core/types';
import {cn} from '../../../lib/utils';
import type {OpenWindowState} from './DesktopWindow';

interface DesktopDockProps {
  pinnedToolIds: string[];
  openWindows: OpenWindowState[];
  activeWindowId: string | null;
  onLaunchOrFocus: (toolId: string) => void;
}

export function DesktopDock({
  pinnedToolIds,
  openWindows,
  activeWindowId,
  onLaunchOrFocus,
}: DesktopDockProps) {
  const openIds = openWindows.map((w) => w.toolId);
  const combinedIds = Array.from(new Set([...pinnedToolIds, ...openIds]));
  const dockTools = combinedIds
    .map((id) => TOOL_MAP[id])
    .filter((t): t is ToolDefinition => Boolean(t));

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)] pb-safe">
      <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-zinc-200/90 bg-white/90 dark:border-zinc-800/90 dark:bg-zinc-900/90 backdrop-blur-xl shadow-lg shadow-black/10 dark:shadow-black/45 overflow-x-auto">
        {dockTools.map((tool) => {
          const Icon = tool.icon;
          const cat = CATEGORY_MAP[tool.category];
          const win = openWindows.find((w) => w.toolId === tool.id);
          const isOpen = Boolean(win);
          const isFocused = activeWindowId === tool.id && win && !win.minimized;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onLaunchOrFocus(tool.id)}
              title={tool.name}
              aria-label={`Buka ${tool.name}`}
              className={cn(
                'group relative flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-transform duration-150 hover:-translate-y-1 active:scale-95 shrink-0',
                isFocused
                  ? 'bg-zinc-100 dark:bg-zinc-800 ring-1 ring-zinc-300 dark:ring-zinc-600'
                  : 'hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70',
              )}
            >
              <div
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
                  cat.accentClass,
                )}
              >
                <Icon className="w-4.5 h-4.5" />
              </div>

              {isOpen && (
                <span
                  className={cn(
                    'absolute bottom-0.5 h-1 rounded-full transition-all',
                    isFocused ? 'w-4 accent-bg' : 'w-1.5 bg-zinc-400 dark:bg-zinc-500',
                  )}
                />
              )}
            </button>
          );
        })}

        {dockTools.length > 0 && (
          <div className="w-px h-7 bg-zinc-200 dark:bg-zinc-800 mx-1 shrink-0" />
        )}

        {/* Quick System Shortcuts */}
        <Link
          to="/"
          title="Kembali ke Mode Sidebar / Dashboard"
          aria-label="Kembali ke Mode Sidebar"
          className="flex items-center justify-center w-11 h-11 rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-transform duration-150 hover:-translate-y-0.5 shrink-0"
        >
          <PanelLeft className="w-4.5 h-4.5" />
        </Link>
        <Link
          to="/settings"
          title="Pengaturan"
          aria-label="Pengaturan"
          className="flex items-center justify-center w-11 h-11 rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 transition-transform duration-150 hover:-translate-y-0.5 shrink-0"
        >
          <Settings className="w-4.5 h-4.5" />
        </Link>
      </div>
    </div>
  );
}
