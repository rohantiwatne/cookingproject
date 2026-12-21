import Link from "next/link";
import { PortalShell } from "@/components/portals/portal-shell";
import { listAdminBookings } from "@/lib/database/admin-bookings";
import { requireAdminSession } from "@/lib/supabase/admin-session";

export default async function AdminOverview() {
  const { admin } = await requireAdminSession();
  const bookingsResult = await listAdminBookings(admin, 1);

  if (bookingsResult.error) {
    throw new Error("Unable to load recent bookings.", {
      cause: bookingsResult.error,
    });
  }

  const latestBooking = bookingsResult.data?.[0];

  return (
    <PortalShell kind="admin" section="overview">
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="border-border bg-background rounded-2xl border p-6">
          <h2 className="font-serif text-2xl">Latest booking</h2>
          {latestBooking ? (
            <>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                {latestBooking.customer?.full_name ?? "A customer"} booked a
                visit assigned to{" "}
                <span className="text-foreground font-bold">
                  {latestBooking.cook_name}
                </span>
                .
              </p>
              <Link
                href="/admin/bookings"
                className="bg-primary text-on-primary mt-5 inline-flex rounded-full px-5 py-3 font-bold"
              >
                View booking details
              </Link>
            </>
          ) : (
            <>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                New customer bookings and their assigned cooks will appear here.
              </p>
              <Link
                href="/admin/bookings"
                className="bg-primary text-on-primary mt-5 inline-flex rounded-full px-5 py-3 font-bold"
              >
                Open bookings
              </Link>
            </>
          )}
        </div>
        <div className="border-border bg-background rounded-2xl border p-6">
          <h2 className="font-serif text-2xl">Cook applications</h2>
          <p className="text-muted-foreground mt-2 leading-relaxed">
            Review new registrations before a cook profile becomes active.
          </p>
          <Link
            href="/admin/cook-verification"
            className="border-primary text-primary mt-5 inline-flex rounded-full border px-5 py-3 font-bold"
          >
            Review cook applications
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
