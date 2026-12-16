export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="bg-background text-muted-foreground grid min-h-[60vh] place-items-center px-6"
    >
      <p className="text-sm font-medium">Loading RasoiGo…</p>
    </main>
  );
}
