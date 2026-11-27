import {useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {Filter, Monitor, Search, Star} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_CATEGORIES, CATEGORY_MAP} from '../../core/categories';
import {TOOL_REGISTRY} from '../../core/registry';
import type {ToolCategoryId} from '../../core/types';
import {useAppStore} from '../../core/store';
import {cn} from '../../lib/utils';
import {Card} from '../../components/ui/Card';
import {Input} from '../../components/ui/FormControls';
import {Button} from '../../components/ui/Button';
import {BottomSheet, EmptyState} from '../../components/ui/Primitives';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('category') as ToolCategoryId | 'all') || 'all';
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId | 'all'>(
    initialCat === 'all' || CATEGORY_MAP[initialCat] ? initialCat : 'all',
  );
  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);

  const handleSelectCategory = (cat: ToolCategoryId | 'all') => {
    setSelectedCategory(cat);
    if (cat === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, {replace: true});
  };

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_REGISTRY.filter((tool) => {
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) {
        return false;
      }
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Katalog Modular · {TOOL_REGISTRY.length} Alat · 100% Offline Ready
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Semua Alat Utilitas
          </h1>
        </div>
        <Link to="/desktop">
          <Button variant="outline" size="sm">
            <Monitor className="w-4 h-4" />
            <span>Tampilan Desktop</span>
          </Button>
        </Link>
      </div>

      {/* Search + Mobile Filter Trigger */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari alat berdasarkan nama, fungsi, atau kata kunci..."
            className="pl-10"
          />
        </div>
        <Button
          variant="outline"
          size="md"
          onClick={() => setSheetOpen(true)}
          className="md:hidden shrink-0"
        >
          <Filter className="w-4 h-4" />
          <span>Filter</span>
        </Button>
      </div>

      {/* Desktop Category Tabs */}
      <div className="hidden md:flex flex-wrap items-center gap-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => handleSelectCategory('all')}
          className={cn(
            'min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
            selectedCategory === 'all'
              ? 'accent-bg text-white border-transparent'
              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800',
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
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectCategory(cat.id)}
              className={cn(
                'min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap',
                active
                  ? 'accent-bg text-white border-transparent'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300 dark:hover:bg-zinc-800',
              )}
            >
              {cat.shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Mobile Bottom Sheet Category Filter */}
      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Filter Kategori">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              handleSelectCategory('all');
              setSheetOpen(false);
            }}
            className={cn(
              'w-full flex items-center justify-between rounded-xl px-4 min-h-[46px] text-sm font-medium transition-colors',
              selectedCategory === 'all'
                ? 'accent-soft-bg accent-text'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800',
            )}
          >
            <span>Semua Kategori</span>
            <span className="font-mono tabular-nums text-xs">{TOOL_REGISTRY.length}</span>
          </button>
          {TOOL_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = TOOL_REGISTRY.filter((t) => t.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  handleSelectCategory(cat.id);
                  setSheetOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between rounded-xl px-4 min-h-[46px] text-sm font-medium transition-colors',
                  active
                    ? 'accent-soft-bg accent-text'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  <span>{cat.label}</span>
                </span>
                <span className="font-mono tabular-nums text-xs">{count}</span>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Tool Grid */}
      {filteredTools.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Alat tidak ditemukan"
          description="Coba kata kunci lain atau ubah filter kategori untuk melihat alat yang tersedia."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('');
                handleSelectCategory('all');
              }}
            >
              Reset Filter
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map((tool) => {
            const Icon = tool.icon;
            const cat = CATEGORY_MAP[tool.category];
            const pinned = pinnedToolIds.includes(tool.id);

            return (
              <Card
                key={tool.id}
                className="group p-4 flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link to={tool.path} className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                        cat.accentClass,
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:accent-text transition-colors truncate">
                        {tool.name}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      togglePinTool(tool.id);
                      toast.success(
                        pinned
                          ? `${tool.shortName} dilepas dari Home`
                          : `${tool.shortName} disematkan ke Home`,
                      );
                    }}
                    aria-label={pinned ? `Lepas sematan ${tool.name}` : `Sematkan ${tool.name}`}
                    className={cn(
                      'w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                      pinned
                        ? 'text-amber-500 bg-amber-500/10'
                        : 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800',
                    )}
                  >
                    <Star className={cn('w-4 h-4', pinned && 'fill-current')} />
                  </button>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/70 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>
                    {cat.shortLabel} · Offline Ready ·{' '}
                    {tool.hasPersistence ? 'Simpan Data' : 'Instan'}
                  </span>
                  <Link
                    to={tool.path}
                    className="font-medium text-zinc-700 dark:text-zinc-300 hover:accent-text whitespace-nowrap ml-2"
                  >
                    Buka →
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
