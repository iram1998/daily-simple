export function ToolSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="w-11 h-11 rounded-xl bg-zinc-200 dark:bg-zinc-800 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3 w-28 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-52 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3.5 w-80 max-w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800/80" />
        <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800/80" />
      </div>
    </div>
  );
}
