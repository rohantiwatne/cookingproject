"use client";

import Link from "next/link";
import { RefreshCcw } from "lucide-react";

export default function CustomerPortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="bg-background grid min-h-screen place-items-center px-5 py-16">
      <section className="border-border bg-card w-full max-w-lg rounded-3xl border p-7 text-center sm:p-10">
        <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
          Something went wrong
        </p>
        <h1 className="mt-3 font-serif text-4xl">Let&apos;s try that again.</h1>
        <p className="text-muted-foreground mt-4 leading-relaxed">
          This page could not load just now. Your saved account and booking
          information have not been changed.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 font-bold"
          >
            <RefreshCcw size={17} aria-hidden="true" /> Try again
          </button>
          <Link
            href="/customer/dashboard"
            className="border-border min-h-11 rounded-full border px-5 py-3 font-bold"
          >
            Go to dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
