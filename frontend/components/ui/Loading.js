export function PageLoading() {
  return <div className="grid min-h-[50vh] place-items-center"><div className="flex items-center gap-3 text-sm text-slate-500"><span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />Loading workspace…</div></div>;
}

export function TableSkeleton({ rows = 5 }) {
  return <div className="space-y-3 p-5">{Array.from({ length: rows }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}</div>;
}

export function EmptyState({ title, description, action }) {
  return <div className="flex flex-col items-center justify-center px-6 py-16 text-center"><div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600">✦</div><h3 className="font-semibold text-slate-900">{title}</h3><p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}
