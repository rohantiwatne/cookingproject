export default function CustomerPortalLoading() {
  return (
    <main className="bg-background min-h-screen" aria-busy="true">
      <div className="border-border bg-card sticky top-0 border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="bg-muted h-7 w-24 animate-pulse rounded-full" />
          <div className="bg-muted h-7 w-24 animate-pulse rounded-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-10">
        <div className="flex gap-2 overflow-hidden">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="bg-muted h-11 w-28 shrink-0 animate-pulse rounded-full lg:w-full"
            />
          ))}
        </div>
        <div className="border-border bg-card min-w-0 rounded-3xl border p-5 sm:p-8 lg:min-h-[560px] lg:p-10">
          <div className="bg-muted h-3 w-28 animate-pulse rounded-full" />
          <div className="bg-muted mt-4 h-10 w-56 animate-pulse rounded-xl" />
          <div className="bg-muted mt-3 h-5 max-w-xl animate-pulse rounded-full" />
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="border-border bg-background h-36 animate-pulse rounded-2xl border"
              />
            ))}
          </div>
          <div className="border-border bg-background mt-6 h-64 animate-pulse rounded-2xl border" />
        </div>
      </div>
    </main>
  );
}
