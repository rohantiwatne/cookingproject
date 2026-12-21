import { CookSchedule } from "@/components/portals/cook-schedule";
import { PortalShell } from "@/components/portals/portal-shell";
import { listCookSchedule } from "@/lib/database/cook-bookings";
import { requireCookSession } from "@/lib/supabase/cook-session";

export default async function CookSchedulePage() {
  const { supabase, userId } = await requireCookSession();
  const scheduleResult = await listCookSchedule(supabase, userId);

  if (scheduleResult.error) {
    throw new Error("Unable to load your cook schedule.", {
      cause: scheduleResult.error,
    });
  }

  return (
    <PortalShell kind="cook" section="schedule">
      <p className="text-muted-foreground mt-8 max-w-2xl leading-relaxed">
        Confirmed visits include the household’s selected menu, cooking address,
        service time, and a live timer. Review each visit before travelling.
      </p>
      <CookSchedule bookings={scheduleResult.data ?? []} />
    </PortalShell>
  );
}
