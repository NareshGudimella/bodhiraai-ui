/**
 * Placeholder for every admin page while its data streams in (hero + panels, as the dashboard kit lays
 * them out). Gives each page segment its own Suspense boundary, so client navigations are instant.
 */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-line">
        <div className="space-y-3 p-6">
          <div className="h-3 w-28 rounded bg-line/70" />
          <div className="h-7 w-64 max-w-full rounded-lg bg-line/70" />
          <div className="h-4 w-96 max-w-full rounded bg-line/50" />
        </div>
        <div className="grid grid-cols-2 border-t border-line lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2 px-6 py-4"><div className="h-3 w-16 rounded bg-line/60" /><div className="h-6 w-12 rounded bg-line/70" /></div>
          ))}
        </div>
      </div>
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => <div key={i} className="h-64 rounded-2xl bg-card ring-1 ring-line" />)}
      </div>
    </div>
  );
}
