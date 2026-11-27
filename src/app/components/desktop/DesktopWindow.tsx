import {Suspense} from 'react';
import {Link} from 'react-router-dom';
import {ExternalLink, Maximize2, Minimize2, Minus, X} from 'lucide-react';
import {motion} from 'motion/react';
import {CATEGORY_MAP} from '../../../core/categories';
import type {ToolDefinition} from '../../../core/types';
import {cn} from '../../../lib/utils';
import {ToolErrorBoundary} from '../ToolErrorBoundary';
import {ToolSkeleton} from '../ToolSkeleton';

export interface OpenWindowState {
  toolId: string;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  offsetIndex: number;
}

interface DesktopWindowProps {
  tool: ToolDefinition;
  windowState: OpenWindowState;
  isFocused: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
}

export function DesktopWindow({
  tool,
  windowState,
  isFocused,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
}: DesktopWindowProps) {
  if (windowState.minimized) return null;

  const Icon = tool.icon;
  const category = CATEGORY_MAP[tool.category];
  const ToolComponent = tool.component;

  const cascadeOffset = (windowState.offsetIndex % 5) * 22;

  return (
    <motion.section
      aria-label={`Jendela ${tool.name}`}
      initial={{opacity: 0, scale: 0.96, y: 12}}
      animate={{opacity: 1, scale: 1, y: 0}}
      exit={{opacity: 0, scale: 0.96, y: 12}}
      transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
      onMouseDown={onFocus}
      style={{
        zIndex: windowState.zIndex,
        ...(windowState.maximized
          ? {}
          : {
              top: `${Math.min(cascadeOffset, 88)}px`,
              left: `${Math.min(cascadeOffset, 88)}px`,
            }),
      }}
      className={cn(
        'flex flex-col overflow-hidden border bg-white dark:bg-zinc-950 transition-shadow duration-150',
        windowState.maximized
          ? 'fixed inset-x-3 top-16 bottom-22 lg:inset-x-5 lg:top-16 lg:bottom-22 rounded-2xl'
          : 'fixed inset-x-3 top-16 bottom-22 lg:absolute lg:inset-auto lg:w-[min(1040px,calc(100%-32px))] lg:h-[min(700px,calc(100vh-190px))] rounded-2xl',
        isFocused
          ? 'border-zinc-400/90 dark:border-zinc-600 shadow-2xl shadow-black/25 dark:shadow-black/60'
          : 'border-zinc-200 dark:border-zinc-800 shadow-lg shadow-black/10',
      )}
    >
      {/* Window Titlebar */}
      <div
        onDoubleClick={onToggleMaximize}
        className="h-11 px-3.5 flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/95 dark:bg-zinc-900/95 backdrop-blur-md select-none shrink-0"
      >
        {/* Left: Window Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={`Tutup ${tool.name}`}
            title="Tutup"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-rose-500/15 hover:text-rose-500 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
            aria-label={`Minimalkan ${tool.name}`}
            title="Minimalkan ke Dock"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-amber-500/15 hover:text-amber-500 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMaximize();
            }}
            aria-label={windowState.maximized ? 'Kembalikan ukuran' : 'Perbesar jendela'}
            title={windowState.maximized ? 'Restore' : 'Maksimalkan'}
            className="hidden sm:flex w-7 h-7 rounded-lg items-center justify-center text-zinc-500 hover:bg-emerald-500/15 hover:text-emerald-500 transition-colors"
          >
            {windowState.maximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Center: App Title */}
        <div className="flex items-center gap-2 min-w-0">
          <div className={cn('w-6 h-6 rounded-md flex items-center justify-center shrink-0', category.accentClass)}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {tool.name}
          </span>
        </div>

        {/* Right: Open Standalone Page */}
        <Link
          to={tool.path}
          title="Buka halaman penuh"
          className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-[11px] font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 transition-colors"
        >
          <span className="hidden sm:inline">Halaman Penuh</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Window Content Viewport */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-50/50 dark:bg-zinc-950">
        <ToolErrorBoundary toolId={tool.id}>
          <Suspense fallback={<ToolSkeleton />}>
            <ToolComponent />
          </Suspense>
        </ToolErrorBoundary>
      </div>
    </motion.section>
  );
}
