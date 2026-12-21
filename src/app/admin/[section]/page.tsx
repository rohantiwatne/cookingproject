import { notFound } from "next/navigation";
import { AdminBookings } from "@/components/portals/admin-bookings";
import { AdminPayoutSettings } from "@/components/portals/admin-payout-settings";
import { AdminRecordPayout } from "@/components/portals/admin-record-payout";
import { AdminSupportRequests } from "@/components/portals/admin-support-requests";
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
    const [settingResult, cooksResult] = await Promise.all([
      admin
        .from("platform_settings")
        .select("numeric_value")
        .eq("key", "cook_payout_percentage")
        .single(),
      admin
        .from("cook_profiles")
        .select("id, display_name")
        .eq("is_active", true)
        .order("display_name"),
    ]);
    const { data, error } = settingResult;
    if (error) {
      throw new Error("Unable to load payout settings.", { cause: error });
    }
    if (cooksResult.error) {
      throw new Error("Unable to load cooks for payouts.", {
        cause: cooksResult.error,
      });
    }

    return (
      <PortalShell kind="admin" section="payments">
        <p className="text-muted-foreground mt-8 max-w-2xl leading-relaxed">
          Configure the share of completed visit value paid to assigned cooks.
          This changes future earnings calculations; no settlement is processed
          yet.
        </p>
        <div className="grid gap-6 xl:grid-cols-2">
          <AdminPayoutSettings initialPercentage={Number(data.numeric_value)} />
          <AdminRecordPayout cooks={cooksResult.data ?? []} />
        </div>
      </PortalShell>
    );
  }

  if (section === "reports") {
    return <AdminSupportRequests admin={admin} />;
  }

  return <PortalShell kind="admin" section={section} />;
}
