import {Link} from 'react-router-dom';
import {ArrowDown, ArrowUp, Plus, Star} from 'lucide-react';
import {toast} from 'sonner';
import {TOOL_MAP} from '../../core/registry';
import {CATEGORY_MAP} from '../../core/categories';
import {useAppStore} from '../../core/store';
import {Card} from '../../components/ui/Card';
import {Button} from '../../components/ui/Button';
import {EmptyState} from '../../components/ui/Primitives';

export function PinnedPage() {
  const pinnedToolIds = useAppStore((s) => s.pinnedToolIds);
  const togglePinTool = useAppStore((s) => s.togglePinTool);
  const movePinnedTool = useAppStore((s) => s.movePinnedTool);

  const pinnedTools = pinnedToolIds
    .map((id) => TOOL_MAP[id])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Akses Favorit · {pinnedTools.length} Alat Disematkan
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Alat Disematkan
          </h1>
        </div>
        <Link to="/tools">
          <Button variant="outline" size="sm">
            <Plus className="w-4 h-4" />
            <span>Tambah Alat</span>
          </Button>
        </Link>
      </div>

      {pinnedTools.length === 0 ? (
        <EmptyState
          icon={Star}
          title="Belum ada alat favorit"
          description="Sematkan alat yang sering Anda gunakan dari Katalog agar muncul di sini dan di Bento Dashboard."
          action={
            <Link to="/tools">
              <Button variant="primary" size="sm">
                Buka Katalog Alat
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pinnedTools.map((tool, index) => {
            const Icon = tool.icon;
            const cat = CATEGORY_MAP[tool.category];
            return (
              <Card key={tool.id} className="p-4 flex flex-col justify-between">
                <Link to={tool.path} className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.accentClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {tool.name}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                      {tool.description}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/70">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Urutan #{index + 1} · {cat.shortLabel}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-[34px] min-w-[34px] p-1"
                      disabled={index === 0}
                      onClick={() => movePinnedTool(tool.id, 'up')}
                      aria-label="Naikkan urutan"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-[34px] min-w-[34px] p-1"
                      disabled={index === pinnedTools.length - 1}
                      onClick={() => movePinnedTool(tool.id, 'down')}
                      aria-label="Turunkan urutan"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-[34px] min-w-[34px] p-1 text-amber-500"
                      onClick={() => {
                        togglePinTool(tool.id);
                        toast.success(`${tool.shortName} dilepas`);
                      }}
                      aria-label="Lepas sematan"
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
