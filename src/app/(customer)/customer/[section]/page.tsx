import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portals/portal-shell";

const customerSections = new Set([
  "profile",
  "addresses",
  "bookings",
  "subscriptions",
  "booking-history",
]);

export default async function CustomerSection({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (!customerSections.has(section)) {
    notFound();
  }

  return <PortalShell kind="customer" section={section} />;
}
