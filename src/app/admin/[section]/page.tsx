import { notFound } from "next/navigation";
import { AdminBookings } from "@/components/portals/admin-bookings";
import { AdminPayoutSettings } from "@/components/portals/admin-payout-settings";
import { AdminCookDirectory } from "@/components/portals/admin-cook-directory";
import { AdminCookReview } from "@/components/portals/admin-cook-review";
import { PortalShell } from "@/components/portals/portal-shell";
import { requireAdminSession } from "@/lib/supabase/admin-session";

const adminSections = new Set([
  "overview",
  "customers",
  "cooks",
  "cook-verification",
  "bookings",
  "subscriptions",
  "payments",
  "service-areas",
  "reports",
]);

export default async function AdminSection({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (!adminSections.has(section)) {
    notFound();
  }

  const { admin } = await requireAdminSession();

  if (section === "cook-verification") {
    return <AdminCookReview admin={admin} />;
  }

  if (section === "cooks") {
    return <AdminCookDirectory admin={admin} />;
  }

  if (section === "bookings") {
    return <AdminBookings admin={admin} />;
  }

  if (section === "payments") {
    const { data, error } = await admin
      .from("platform_settings")
      .select("numeric_value")
      .eq("key", "cook_payout_percentage")
      .single();
    if (error) {
      throw new Error("Unable to load payout settings.", { cause: error });
    }

    return (
      <PortalShell kind="admin" section="payments">
        <p className="text-muted-foreground mt-8 max-w-2xl leading-relaxed">
          Configure the share of completed visit value paid to assigned cooks.
          This changes future earnings calculations; no settlement is processed
          yet.
        </p>
        <AdminPayoutSettings initialPercentage={Number(data.numeric_value)} />
      </PortalShell>
    );
  }

  return <PortalShell kind="admin" section={section} />;
}
