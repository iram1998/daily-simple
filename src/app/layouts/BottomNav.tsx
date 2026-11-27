import {Link, useLocation} from 'react-router-dom';
import {Home, LayoutGrid, Settings, Star} from 'lucide-react';
import {cn} from '../../lib/utils';

const MOBILE_TABS = [
  {path: '/', label: 'Home', icon: Home},
  {path: '/tools', label: 'Tools', icon: LayoutGrid},
  {path: '/pinned', label: 'Pinned', icon: Star},
  {path: '/settings', label: 'Settings', icon: Settings},
];

export function BottomNav() {
  const location = useLocation();

  return (
    <nav
      aria-label="Navigasi utama mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 bg-white/85 dark:border-zinc-800/80 dark:bg-zinc-950/85 backdrop-blur-md pb-safe"
    >
      <div className="grid grid-cols-4 h-15 max-w-lg mx-auto">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(tab.path) ||
                (tab.path === '/tools' && location.pathname.startsWith('/tools/'));
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors',
                active ? 'accent-text' : 'text-zinc-500 dark:text-zinc-400',
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
