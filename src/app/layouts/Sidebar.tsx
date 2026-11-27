import {Link, useLocation} from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutGrid,
  Monitor,
  Settings,
  Star,
} from 'lucide-react';
import {TOOL_CATEGORIES} from '../../core/categories';
import {TOOL_REGISTRY} from '../../core/registry';
import {useAppStore} from '../../core/store';
import {cn} from '../../lib/utils';
import {PWAInstallButton} from '../components/PWAInstallButton';

const PRIMARY_NAV = [
  {path: '/', label: 'Dashboard', icon: Home},
  {path: '/desktop', label: 'Desktop Apps', icon: Monitor},
  {path: '/tools', label: 'Semua Alat', icon: LayoutGrid},
  {path: '/pinned', label: 'Disematkan', icon: Star},
  {path: '/settings', label: 'Pengaturan', icon: Settings},
];

export function Sidebar() {
  const location = useLocation();
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col shrink-0 h-screen sticky top-0 border-r border-zinc-200 bg-white/80 dark:border-zinc-800/80 dark:bg-zinc-950/90 backdrop-blur-md transition-[width] duration-200 ease-out z-30',
        collapsed ? 'w-[68px]' : 'w-[256px]',
      )}
    >
      {/* Brand Header */}
      <div className="h-14 flex items-center justify-between px-3.5 border-b border-zinc-200 dark:border-zinc-800/80 shrink-0">
        <Link
          to="/"
          className={cn(
            'flex items-center gap-2.5 min-w-0',
            collapsed && 'justify-center w-full',
          )}
          title="Daily Mini Toolbox"
        >
          <img
            src="/icon.svg"
            alt="Daily Mini Toolbox"
            className="w-7 h-7 rounded-lg shrink-0"
          />
          {!collapsed && (
            <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap truncate">
              Mini Toolbox
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Perkecil sidebar"
            className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center py-2 border-b border-zinc-200 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Perluas sidebar"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Scroll Area */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {/* Core Pages */}
        <div className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-2.5 min-h-[40px] text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-0',
                  active
                    ? 'accent-soft-bg accent-text'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100',
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </Link>
            );
          })}
        </div>

        {/* Registry-Driven Categories & Tools */}
        {TOOL_CATEGORIES.map((category) => {
          const toolsInCategory = TOOL_REGISTRY.filter((t) => t.category === category.id);
          if (toolsInCategory.length === 0) return null;

          return (
            <div key={category.id} className="space-y-1">
              {!collapsed ? (
                <div className="px-2.5 pb-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                  {category.shortLabel}
                </div>
              ) : (
                <div className="mx-2 my-1 border-t border-zinc-200 dark:border-zinc-800/80" />
              )}

              {toolsInCategory.map((tool) => {
                const ToolIcon = tool.icon;
                const active = location.pathname === tool.path;
                return (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    title={collapsed ? tool.name : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 min-h-[38px] text-[13px] transition-colors',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-zinc-100 text-zinc-900 font-medium dark:bg-zinc-800/90 dark:text-zinc-100'
                        : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100',
                    )}
                  >
                    <ToolIcon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        active ? category.iconColorClass : 'text-zinc-400 dark:text-zinc-500',
                      )}
                    />
                    {!collapsed && (
                      <span className="truncate whitespace-nowrap">{tool.shortName}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Install Prompt if installable */}
      {!collapsed && (
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800/80 empty:hidden">
          <PWAInstallButton />
        </div>
      )}
    </aside>
  );
}
