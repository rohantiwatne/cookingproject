import Link from "next/link";
import { ArrowRight, CalendarDays, ChefHat } from "lucide-react";
import { PortalShell } from "@/components/portals/portal-shell";
import { CustomerBookingControls } from "@/components/portals/customer-booking-controls";
import { listCustomerAddresses } from "@/lib/database/customer-addresses";
import { listCustomerBookings } from "@/lib/database/customer-bookings";
import { isCustomerBookingChangeAllowed } from "@/lib/customer-booking-management";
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

export default async function CustomerBookingsPage() {
  const { supabase, userId } = await requireCustomerSession();
  const [bookingsResult, addressesResult] = await Promise.all([
    listCustomerBookings(supabase, userId),
    listCustomerAddresses(supabase, userId),
  ]);

  if (bookingsResult.error) {
    throw new Error("Unable to load your bookings.", {
      cause: bookingsResult.error,
    });
  }
  if (addressesResult.error) {
    throw new Error("Unable to load your saved addresses.", {
      cause: addressesResult.error,
    });
  }

  const addressLabels = new Map(
    (addressesResult.data ?? []).map((address) => [
      address.id,
      `${address.label} · ${address.city} ${address.postal_code}`,
    ]),
  );
  const bookings = bookingsResult.data ?? [];
  const now = new Date();

  return (
    <PortalShell kind="customer" section="bookings">
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted-foreground leading-relaxed">
          Your home-cooking visits and weekly schedules. Cancelled bookings stay
          here for your records.
        </p>
        <Link
          href="/customer/bookings/new"
          className="bg-primary text-on-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
        >
          Find a cook <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="border-border bg-background mt-8 rounded-2xl border border-dashed p-6">
          <p className="font-semibold">No bookings yet</p>
          <p className="text-muted-foreground mt-2 leading-relaxed">
            Choose a start time and group size to see cooks available for your
            address.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const timing =
              booking.schedule_type === "one_time"
                ? `One-time · ${booking.service_date}`
                : `Weekly · From ${booking.subscription_start_date ?? "saved start date"} · ${(
                    booking.weekdays ?? []
                  )
                    .map((day) => weekdayNames[day])
                    .join(", ")}`;
            const selectedItems = bookingMenuItemsSnapshotSchema.parse(
              booking.selected_items,
            );

            return (
              <li key={booking.id}>
                <article className="border-border bg-background rounded-2xl border p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-accent text-xs font-bold tracking-wider uppercase">
                        {booking.status}
                      </p>
                      <h2 className="mt-2 font-serif text-2xl">
                        {booking.cuisine
                          ? `${booking.cuisine} cooking`
                          : "Home cooking"}
                      </h2>
                    </div>
                    <span className="bg-muted text-primary inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold">
                      <ChefHat size={16} aria-hidden="true" />
                      {booking.cook_name}
                    </span>
                  </div>
                  <div className="text-muted-foreground mt-5 grid gap-3 text-sm sm:grid-cols-2">
                    <p className="inline-flex items-center gap-2">
                      <CalendarDays size={16} aria-hidden="true" />
                      {timing}
                    </p>
                    <p>{booking.start_time.slice(0, 5)} IST</p>
                    {booking.party_size !== null && (
                      <p>
                        {booking.party_size}{" "}
                        {booking.party_size === 1 ? "person" : "people"}
                      </p>
                    )}
                    <p>
                      {addressLabels.get(booking.address_id) ?? "Saved address"}
                    </p>
                    <p>
                      {booking.assignment_mode === "auto"
                        ? "Automatically assigned"
                        : "Cook selected by you"}
                    </p>
                  </div>
                  {selectedItems.length > 0 && (
                    <p className="text-muted-foreground mt-5 border-t pt-4 text-sm">
                      <span className="text-foreground font-semibold">
                        Menu:
                      </span>{" "}
                      {selectedItems
                        .map((item) =>
                          item.kind === "extra"
                            ? `${item.name} (optional extra)`
                            : item.name,
                        )
                        .join(", ")}
                    </p>
                  )}
                  {booking.status === "confirmed" && (
                    <CustomerBookingControls
                      key={`${booking.id}-${booking.service_date ?? booking.weekdays?.join("-") ?? ""}-${booking.start_time}`}
                      booking={booking}
                      canChange={isCustomerBookingChangeAllowed(booking, now)}
                    />
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </PortalShell>
  );
}
