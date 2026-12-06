export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bg-white border border-zinc-200 rounded-lg overflow-hidden animate-pulse">
          <div className="aspect-[4/3] bg-zinc-200/70" />
          <div className="p-4 space-y-2.5">
            <div className="h-3 w-24 bg-zinc-200 rounded" />
            <div className="h-5 w-3/4 bg-zinc-200 rounded" />
            <div className="h-4 w-1/3 bg-zinc-200 rounded mt-3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="border border-slate-200 rounded-lg bg-white overflow-hidden animate-pulse">
      <div className="h-10 bg-slate-100 border-b border-slate-200" />
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3 border-b border-slate-100 last:border-b-0">
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-4 flex-1 bg-slate-200/70 rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}
