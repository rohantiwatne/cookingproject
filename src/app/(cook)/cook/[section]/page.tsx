import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portals/portal-shell";

const cookSections = new Set([
  "profile",
  "skills",
  "availability",
  "booking-requests",
  "earnings",
]);

export default async function CookSection({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (!cookSections.has(section)) {
    notFound();
  }

  return <PortalShell kind="cook" section={section} />;
}
