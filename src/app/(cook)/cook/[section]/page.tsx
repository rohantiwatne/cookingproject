import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portals/portal-shell";
import { requireCookSession } from "@/lib/supabase/cook-session";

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

  await requireCookSession();

  return <PortalShell kind="cook" section={section} />;
}
