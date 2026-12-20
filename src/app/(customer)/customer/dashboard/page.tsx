import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  MapPin,
  ShoppingBasket,
  Utensils,
} from "lucide-react";
import { PortalShell } from "@/components/portals/portal-shell";
import { listCustomerAddresses } from "@/lib/database/customer-addresses";
import { listCustomerBookings } from "@/lib/database/customer-bookings";
import { getNextCookVisit } from "@/lib/cook-schedule";
import { requireCustomerSession } from "@/lib/supabase/customer-session";
import { bookingMenuItemsSnapshotSchema } from "@/lib/validation/customer-booking";

const weekdayNames = [
  "",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function formatVisitDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(timestamp);
}

function formatVisitTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2020, 0, 1, hours, minutes)));
}

export default async function CustomerDashboard() {
  const { supabase, userId } = await requireCustomerSession();
  const [profileResult, addressesResult, bookingsResult] = await Promise.all([
    supabase
      .from("customer_profiles")
      .select("full_name")
      .eq("user_id", userId)
      .maybeSingle(),
    listCustomerAddresses(supabase, userId),
    listCustomerBookings(supabase, userId),
  ]);

  if (profileResult.error) {
    throw new Error("Unable to load your customer profile.", {
      cause: profileResult.error,
    });
  }
  if (!profileResult.data) {
    throw new Error("The customer profile for this account was not found.");
  }
  if (addressesResult.error) {
    throw new Error("Unable to load your saved addresses.", {
      cause: addressesResult.error,
    });
  }
  if (bookingsResult.error) {
    throw new Error("Unable to load your bookings.", {
      cause: bookingsResult.error,
    });
  }

  const addresses = addressesResult.data ?? [];
  const bookings = bookingsResult.data ?? [];
  const activeBookings = bookings.filter(
    (booking) => booking.status === "confirmed",
  );
  const now = new Date();
  const upcoming = activeBookings
    .map((booking) => ({
      booking,
      visit: getNextCookVisit(booking, now),
    }))
    .filter(
      (
        entry,
      ): entry is {
        booking: (typeof activeBookings)[number];
        visit: NonNullable<ReturnType<typeof getNextCookVisit>>;
      } => entry.visit !== null,
    )
    .sort((left, right) => left.visit.startAt - right.visit.startAt);
  const nextBooking = upcoming[0];
  const recentBookings = bookings.slice(0, 3);
  const defaultAddress =
    addresses.find((address) => address.is_default) ?? addresses[0];

  return (
    <PortalShell kind="customer" section="dashboard">
      <div className="mt-8 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-muted-foreground">Welcome back,</p>
          <h2 className="mt-1 font-serif text-3xl">
            {profileResult.data.full_name}
          </h2>
          <p className="text-muted-foreground mt-2 max-w-2xl leading-relaxed">
            Choose what feels right for your home, then manage visits from one
            place.
          </p>
        </div>
        <Link
          href="/customer/menu"
          className="bg-primary text-primary-foreground inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 font-bold"
        >
          Browse menu <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="border-border bg-background rounded-2xl border p-5">
          <CalendarDays className="text-primary" size={21} aria-hidden="true" />
          <p className="mt-4 font-serif text-3xl">{activeBookings.length}</p>
          <p className="text-muted-foreground mt-1 text-sm">Active bookings</p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-5">
          <MapPin className="text-primary" size={21} aria-hidden="true" />
          <p className="mt-4 font-serif text-3xl">{addresses.length}</p>
          <p className="text-muted-foreground mt-1 text-sm">Saved addresses</p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-5">
          <ChefHat className="text-primary" size={21} aria-hidden="true" />
          <p className="mt-4 font-serif text-3xl">{upcoming.length}</p>
          <p className="text-muted-foreground mt-1 text-sm">Upcoming visits</p>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <section
          className="border-border bg-background rounded-2xl border p-5 sm:p-6"
          aria-labelledby="next-visit-heading"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="next-visit-heading" className="font-serif text-2xl">
              Next cooking visit
            </h2>
            <Link
              href="/customer/bookings"
              className="text-primary text-sm font-bold underline underline-offset-4"
            >
              All bookings
            </Link>
          </div>

          {nextBooking ? (
            <div className="mt-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-accent text-xs font-bold tracking-wider uppercase">
                    Confirmed · {nextBooking.booking.cook_name}
                  </p>
                  <p className="mt-2 font-serif text-2xl">
                    {formatVisitDate(nextBooking.visit.startAt)}
                  </p>
                  <p className="text-muted-foreground mt-1">
                    {formatVisitTime(nextBooking.booking.start_time)}–
                    {formatVisitTime(nextBooking.booking.end_time)} IST
                  </p>
                </div>
                <span className="bg-muted text-primary rounded-full px-3 py-2 text-sm font-semibold">
                  {nextBooking.booking.party_size}{" "}
                  {nextBooking.booking.party_size === 1 ? "person" : "people"}
                </span>
              </div>
              <p className="text-muted-foreground mt-5 border-t pt-4 text-sm leading-relaxed">
                {nextBooking.booking.schedule_type === "recurring"
                  ? `Weekly · ${(nextBooking.booking.weekdays ?? [])
                      .map((day) => weekdayNames[day])
                      .join(", ")}`
                  : "One-time visit"}
              </p>
            </div>
          ) : (
            <div className="bg-muted mt-6 rounded-xl p-5">
              <p className="font-semibold">No upcoming visit</p>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                Browse the menu and select your dishes to begin a booking.
              </p>
              <Link
                href="/customer/menu"
                className="text-primary mt-4 inline-flex items-center gap-2 font-bold"
              >
                Choose your menu <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        <section
          className="border-border bg-background rounded-2xl border p-5 sm:p-6"
          aria-labelledby="service-address-heading"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="service-address-heading" className="font-serif text-2xl">
              Service address
            </h2>
            <MapPin className="text-primary" size={20} aria-hidden="true" />
          </div>
          {defaultAddress ? (
            <div className="mt-6">
              <p className="font-bold">{defaultAddress.label}</p>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {defaultAddress.address_line_1}
                {defaultAddress.address_line_2
                  ? `, ${defaultAddress.address_line_2}`
                  : ""}
                <br />
                {defaultAddress.city}, {defaultAddress.state}{" "}
                {defaultAddress.postal_code}
              </p>
              <Link
                href="/customer/addresses"
                className="text-primary mt-5 inline-flex font-bold underline underline-offset-4"
              >
                Manage addresses
              </Link>
            </div>
          ) : (
            <div className="bg-muted mt-6 rounded-xl p-5">
              <p className="font-semibold">No address saved</p>
              <p className="text-muted-foreground mt-2 text-sm">
                Add the place where your cook will prepare meals.
              </p>
              <Link
                href="/customer/addresses"
                className="text-primary mt-4 inline-flex font-bold"
              >
                Add an address <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
      </div>

      <section className="mt-8" aria-labelledby="quick-actions-heading">
        <h2 id="quick-actions-heading" className="font-serif text-2xl">
          Quick actions
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link
            href="/customer/menu"
            className="border-border bg-background hover:border-primary group flex items-center gap-4 rounded-2xl border p-5 transition-colors"
          >
            <span className="bg-muted text-primary grid size-12 place-items-center rounded-full">
              <ShoppingBasket size={21} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Choose dishes</span>
              <span className="text-muted-foreground mt-1 block text-sm">
                Build a home-cooking menu for your next visit.
              </span>
            </span>
            <ArrowRight
              size={18}
              className="text-muted-foreground group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/customer/bookings"
            className="border-border bg-background hover:border-primary group flex items-center gap-4 rounded-2xl border p-5 transition-colors"
          >
            <span className="bg-muted text-primary grid size-12 place-items-center rounded-full">
              <Utensils size={21} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Manage bookings</span>
              <span className="text-muted-foreground mt-1 block text-sm">
                Review schedules, cooks, and selected menus.
              </span>
            </span>
            <ArrowRight
              size={18}
              className="text-muted-foreground group-hover:text-primary"
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>

      {recentBookings.length > 0 && (
        <section className="mt-8" aria-labelledby="recent-bookings-heading">
          <h2 id="recent-bookings-heading" className="font-serif text-2xl">
            Recent bookings
          </h2>
          <ul className="divide-border border-border mt-4 divide-y rounded-2xl border">
            {recentBookings.map((booking) => {
              const menuItems = bookingMenuItemsSnapshotSchema.parse(
                booking.selected_items,
              );
              return (
                <li
                  key={booking.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold">{booking.cook_name}</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {booking.schedule_type === "recurring"
                        ? "Recurring weekly"
                        : booking.service_date}{" "}
                      · {booking.start_time.slice(0, 5)} IST
                    </p>
                    {menuItems.length > 0 && (
                      <p className="text-muted-foreground mt-1 line-clamp-1 text-sm">
                        {menuItems.map((item) => item.name).join(", ")}
                      </p>
                    )}
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold ${
                      booking.status === "confirmed"
                        ? "bg-muted text-primary"
                        : "bg-background text-muted-foreground"
                    }`}
                  >
                    {booking.status}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </PortalShell>
  );
}
