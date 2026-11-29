/**
 * Placeholder for every student page while its data streams in. Gives each page
 * segment its own Suspense boundary, so client navigations are instant.
 */
export default function StudentLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="rounded-2xl bg-card p-6 shadow-card ring-1 ring-line">
        <div className="flex gap-5">
          <div className="size-16 shrink-0 rounded-2xl bg-line/60" />
          <div className="flex-1">
            <div className="h-3 w-28 rounded bg-line/60" />
            <div className="mt-3 h-7 w-56 max-w-full rounded-lg bg-line/70" />
            <div className="mt-3 h-4 w-80 max-w-full rounded bg-line/50" />
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-card shadow-card ring-1 ring-line" />
        ))}
      </div>
    </div>
  );
}
