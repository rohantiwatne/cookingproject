import { notFound } from "next/navigation";
import { AdminBookings } from "@/components/portals/admin-bookings";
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

  return <PortalShell kind="admin" section={section} />;
}
