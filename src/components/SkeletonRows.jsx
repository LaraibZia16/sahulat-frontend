export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 w-full animate-pulse rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-40 rounded bg-slate-200" />
            <div className="h-3.5 w-20 rounded bg-slate-200" />
          </div>
          <div className="mt-2 h-2.5 w-64 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
