/** Placeholder for /super (the dashboard) while its data streams in. Other super pages use `list-loading.tsx`. */
export default function SuperDashboardLoading() {
  const bone = "rounded bg-line/60";
  const card = "rounded-card bg-card shadow-card ring-1 ring-line";
  return (
    <div aria-busy="true" aria-label="Loading dashboard" role="status" className="animate-pulse space-y-6 motion-reduce:animate-none">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className={`mb-2 h-3 w-40 ${bone}`} />
          <div className={`mb-2 h-8 w-64 ${bone}`} />
          <div className={`h-4 w-72 max-w-full ${bone}`} />
        </div>
        <div className="flex gap-2">
          {[36, 40, 20, 20].map((w, i) => <div key={i} className={`h-9 rounded-lg bg-line/60`} style={{ width: `${w * 4}px` }} />)}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className={`h-28 ${card}`} />)}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <div className={`h-96 md:col-span-2 lg:col-span-8 ${card}`} />
        <div className={`h-96 md:col-span-2 lg:col-span-4 ${card}`} />
        {Array.from({ length: 3 }, (_, i) => <div key={i} className={`h-64 lg:col-span-4 ${card}`} />)}
        <div className={`h-72 md:col-span-2 lg:col-span-6 ${card}`} />
        <div className={`h-72 md:col-span-2 lg:col-span-6 ${card}`} />
      </div>
    </div>
  );
}
