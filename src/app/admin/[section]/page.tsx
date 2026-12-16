import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portals/portal-shell";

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

  return <PortalShell kind="admin" section={section} />;
}
