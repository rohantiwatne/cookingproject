import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import { signOutCustomer } from "@/app/actions/customer-sign-out";

type PortalKind = "customer" | "cook" | "admin";

const portalLinks: Record<PortalKind, { label: string; href: string }[]> = {
  customer: [
    "Dashboard",
    "Profile",
    "Addresses",
    "Bookings",
    "Subscriptions",
    "Booking history",
  ].map((label) => ({
    label,
    href: `/customer/${label.toLowerCase().replaceAll(" ", "-")}`,
  })),
  cook: [
    "Dashboard",
    "Profile",
    "Skills",
    "Availability",
    "Booking requests",
    "Earnings",
  ].map((label) => ({
    label,
    href: `/cook/${label.toLowerCase().replaceAll(" ", "-")}`,
  })),
  admin: [
    "Overview",
    "Customers",
    "Cooks",
    "Cook verification",
    "Bookings",
    "Subscriptions",
    "Payments",
    "Service areas",
    "Reports",
  ].map((label) => ({
    label,
    href: `/admin/${label.toLowerCase().replaceAll(" ", "-")}`,
  })),
};

const descriptions: Record<PortalKind, string> = {
  customer: "Your home cooking, all in one place.",
  cook: "Your work, schedule, and next steps.",
  admin: "A starting point for platform operations.",
};

export function PortalShell({
  kind,
  section,
  children,
}: {
  kind: PortalKind;
  section: string;
  children?: ReactNode;
}) {
  const title = section
    .replaceAll("-", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const links = portalLinks[kind];

  return (
    <main className="bg-background min-h-screen">
      <header className="border-border bg-card border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            rasoi<span className="text-accent">go</span>
          </Link>
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm font-semibold"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to website
          </Link>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:px-8 md:py-12 lg:grid-cols-[240px_1fr]">
        <aside className="border-border bg-card rounded-3xl border p-5">
          <div className="border-border flex items-center gap-3 border-b pb-5">
            <span className="bg-muted text-primary grid size-11 place-items-center rounded-full">
              <CircleUserRound aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold">
                {kind === "admin"
                  ? "Admin"
                  : kind === "cook"
                    ? "Cook portal"
                    : "Customer portal"}
              </p>
              <p className="text-muted-foreground text-xs">Local preview</p>
            </div>
          </div>
          <nav
            aria-label={`${kind} portal navigation`}
            className="mt-4 flex flex-col gap-1"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.href.endsWith(section) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${link.href.endsWith(section) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <LayoutDashboard size={16} aria-hidden="true" /> {link.label}
              </Link>
            ))}
          </nav>
          {kind === "customer" ? (
            <form
              action={signOutCustomer}
              className="border-border mt-4 border-t pt-4"
            >
              <button
                type="submit"
                className="text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors"
              >
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </form>
          ) : null}
        </aside>
        <section
          className="border-border bg-card min-h-[440px] rounded-3xl border p-6 sm:p-10"
          aria-labelledby="portal-title"
        >
          <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
            {kind} workspace
          </p>
          <h1 id="portal-title" className="mt-3 font-serif text-4xl">
            {title}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-xl leading-relaxed">
            {descriptions[kind]}{" "}
            {kind === "customer"
              ? "Customer registration and sign-in are available; booking workflows are still being built."
              : "This Phase 1 layout is a foundation only; accounts and workflows are intentionally not active yet."}
          </p>
          {children ?? (
            <div className="border-border bg-background mt-10 rounded-2xl border border-dashed p-6">
              <p className="font-semibold">
                Your {title.toLowerCase()} space is ready to shape.
              </p>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                This screen is an early layout preview and does not show saved
                account details. Booking and payment features are not active
                yet.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
