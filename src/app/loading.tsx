export default function Loading() {
  return (
    <main aria-busy="true" aria-live="polite" className="bg-background min-h-[60vh] px-5 py-16 md:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="bg-muted h-4 w-32 rounded-full" />
        <div className="bg-muted mt-5 h-12 max-w-xl rounded-2xl" />
        <div className="bg-muted mt-4 h-20 max-w-2xl rounded-2xl" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="bg-muted h-48 rounded-2xl" />
          ))}
        </div>
      </div>
    </main>
  );
}
