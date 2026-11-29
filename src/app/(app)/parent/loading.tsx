/**
 * Placeholder for every parent page while its data streams in: a hero with a stats strip and two
 * panels. Gives each page segment its own Suspense boundary, so client navigations are instant.
 */
export default function ParentLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-line">
        <div className="flex gap-5 p-6">
          <div className="size-16 rounded-2xl bg-line/70" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3 w-24 rounded bg-line/60" />
            <div className="h-7 w-56 max-w-full rounded-lg bg-line/70" />
            <div className="h-4 w-80 max-w-full rounded bg-line/50" />
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-line lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2 px-6 py-4">
              <div className="h-3 w-16 rounded bg-line/60" />
              <div className="h-6 w-12 rounded bg-line/70" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="h-64 rounded-2xl bg-card ring-1 ring-line" />
        ))}
      </div>
    </div>
  );
}
