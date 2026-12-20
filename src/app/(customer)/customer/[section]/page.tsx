import { notFound, redirect } from "next/navigation";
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

  if (section === "subscriptions") {
    redirect("/customer/bookings?view=subscriptions");
  }

  if (section === "booking-history") {
    redirect("/customer/bookings?view=history");
  }

  return <PortalShell kind="customer" section={section} />;
}
