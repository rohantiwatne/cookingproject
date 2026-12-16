"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="bg-background text-foreground grid min-h-[60vh] place-items-center px-6 py-16">
      <section className="max-w-lg text-center" aria-labelledby="error-title">
        <p className="text-accent text-sm font-bold tracking-[0.16em] uppercase">
          Something went wrong
        </p>
        <h1 id="error-title" className="mt-3 font-serif text-4xl">
          Let&apos;s try that again.
        </h1>
        <p className="text-muted-foreground mt-4 leading-relaxed">
          This page could not load just now. Your information has not been
          changed.
        </p>
        <button
          type="button"
          onClick={reset}
          className="bg-primary text-primary-foreground mt-7 rounded-full px-6 py-3 text-sm font-bold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
