import {Star} from 'lucide-react';
import {CATEGORY_MAP} from '../../core/categories';
import {useAppStore} from '../../core/store';
import type {ToolDefinition} from '../../core/types';
import {cn} from '../../lib/utils';
import {Button} from '../../components/ui/Button';
import {toast} from 'sonner';

interface ToolHeaderProps {
  tool: ToolDefinition;
  actions?: React.ReactNode;
}

export function ToolHeader({tool, actions}: ToolHeaderProps) {
  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);
  const isPinned = pinnedToolIds.includes(tool.id);
  const category = CATEGORY_MAP[tool.category];
  const Icon = tool.icon;

  const handleTogglePin = () => {
    togglePinTool(tool.id);
    toast.success(isPinned ? `${tool.shortName} dilepas dari Home` : `${tool.shortName} disematkan ke Home`);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-200 dark:border-zinc-800/80">
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          className={cn(
            'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
            category.accentClass,
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-0.5">
            <span>{category.shortLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{tool.hasPersistence ? 'Tersimpan lokal' : 'Instan tanpa penyimpanan'}</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
            {tool.name}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
            {tool.description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {actions}
        <Button
          variant="outline"
          size="sm"
          onClick={handleTogglePin}
          aria-label={isPinned ? 'Lepas sematan' : 'Sematkan ke Home'}
          className={cn(
            'min-h-[40px] px-3',
            isPinned && 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
          )}
        >
          <Star className={cn('w-4 h-4', isPinned && 'fill-current')} />
          <span>{isPinned ? 'Disematkan' : 'Sematkan'}</span>
        </Button>
      </div>
    </div>
  );
}
