import Link from "next/link";
import type { ReactNode } from "react";
import {
  Banknote,
  CalendarDays,
  CircleUserRound,
  Clock3,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquareMore,
  Sparkles,
  UserRound,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { signOutPortal } from "@/app/actions/customer-sign-out";

type PortalKind = "customer" | "cook" | "admin";
type PortalLink = { label: string; href: string; icon?: LucideIcon };

const portalLinks: Record<PortalKind, PortalLink[]> = {
  customer: [
    { label: "Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
    { label: "Menu", href: "/customer/menu", icon: Utensils },
    { label: "Profile", href: "/customer/profile", icon: UserRound },
    { label: "Addresses", href: "/customer/addresses", icon: MapPin },
    { label: "Bookings", href: "/customer/bookings", icon: CalendarDays },
  ],
  cook: [
    { label: "Dashboard", href: "/cook/dashboard", icon: LayoutDashboard },
    { label: "Schedule", href: "/cook/schedule", icon: CalendarDays },
    { label: "Earnings", href: "/cook/earnings", icon: Banknote },
    { label: "Profile", href: "/cook/profile", icon: UserRound },
    { label: "Skills", href: "/cook/skills", icon: Sparkles },
    { label: "Availability", href: "/cook/availability", icon: Clock3 },
    {
      label: "Booking support",
      href: "/cook/booking-requests",
      icon: MessageSquareMore,
    },
  ],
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

const customerDescriptions: Record<string, string> = {
  dashboard:
    "A quick view of your next visit, saved address, and the actions that matter most.",
  profile:
    "Keep the account details cooks and booking support need up to date.",
  addresses:
    "Save the homes and workplaces where your cooks should prepare meals.",
  bookings:
    "Review upcoming visits, weekly subscriptions, and completed or cancelled bookings.",
};

const descriptions: Record<PortalKind, string> = {
  customer: "Your home cooking, all in one place.",
  cook: "Your cook application, schedule, and upcoming home visits.",
  admin: "Review cook applications and manage platform operations.",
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
  const links =
    kind === "cook" && section === "application-status"
      ? []
      : portalLinks[kind];

  return (
    <main className="bg-background portal-wash min-h-screen">
      <header className="border-border/80 bg-card sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link
            href={kind === "customer" ? "/customer/dashboard" : "/"}
            className="text-xl font-extrabold tracking-tight"
          >
            rasoi<span className="text-accent">go</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="bg-sun-soft/70 text-foreground rounded-full px-3 py-1.5 text-xs font-bold tracking-wide uppercase">
              {kind === "customer"
                ? "Your kitchen"
                : kind === "cook"
                  ? "Cook portal"
                  : "Admin"}
            </span>
            <form action={signOutPortal.bind(null, kind)} className="lg:hidden">
              <button
                type="submit"
                aria-label="Sign out"
                className="text-muted-foreground hover:bg-muted grid size-11 place-items-center rounded-full"
              >
                <LogOut size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[224px_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:py-10">
        <aside className="lg:border-border lg:bg-card min-w-0 lg:sticky lg:top-24 lg:h-fit lg:rounded-3xl lg:border lg:p-4">
          <div className="mb-4 hidden items-center gap-3 px-2 pb-4 lg:flex">
            <span className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-full">
              <CircleUserRound aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold">
                {kind === "admin"
                  ? "Admin"
                  : kind === "cook"
                    ? "Cook portal"
                    : "Customer portal"}
              </p>
              <p className="text-muted-foreground text-xs">
                {kind === "customer" ? "Your workspace" : "Protected workspace"}
              </p>
            </div>
          </div>

          {links.length > 0 && (
            <nav
              aria-label={`${kind} portal navigation`}
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0"
            >
              {links.map((link) => {
                const Icon = link.icon ?? LayoutDashboard;
                const isCurrent = link.href.endsWith(section);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 py-2.5 text-sm font-semibold transition-colors lg:rounded-xl ${
                      isCurrent
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground lg:border-transparent"
                    }`}
                  >
                    <Icon size={16} aria-hidden="true" /> {link.label}
                  </Link>
                );
              })}
            </nav>
          )}

          <form
            action={signOutPortal.bind(null, kind)}
            className="border-border mt-4 hidden border-t pt-4 lg:block"
          >
            <button
              type="submit"
              className="text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors"
            >
              <LogOut size={16} aria-hidden="true" />
              Sign out
            </button>
          </form>
        </aside>

        <section
          className="border-border/80 bg-card min-w-0 rounded-[2rem] border p-5 shadow-[0_18px_60px_rgba(24,58,60,0.065)] sm:p-8 lg:min-h-[560px] lg:p-10"
          aria-labelledby="portal-title"
        >
          <div className="flex items-center gap-2">
            <span
              className="bg-saffron size-2 rounded-full"
              aria-hidden="true"
            />
            <p className="text-accent text-xs font-bold tracking-[0.18em] uppercase">
              {kind} workspace
            </p>
          </div>
          <h1
            id="portal-title"
            className="mt-3 font-serif text-4xl tracking-[-0.025em]"
          >
            {title}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            {kind === "customer"
              ? (customerDescriptions[section] ?? descriptions[kind])
              : kind === "cook"
                ? section === "schedule"
                  ? "Your confirmed visits, customer menus, service addresses, and live visit timers."
                  : "Prepare for your next visit and keep your confirmed cooking schedule in one place."
                : "Only explicitly allowlisted administrators can access this workspace."}
          </p>
          {children ?? (
            <div className="border-border bg-background mt-8 rounded-2xl border border-dashed p-6">
              <p className="font-semibold">
                {kind === "admin"
                  ? `This ${title.toLowerCase()} workspace is protected.`
                  : `Manage ${title.toLowerCase()} from this workspace.`}
              </p>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {kind === "admin"
                  ? "Use Cook verification to review new cook applications."
                  : "Use the portal navigation to view your available information."}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
