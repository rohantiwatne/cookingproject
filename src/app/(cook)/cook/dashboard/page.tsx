import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PortalShell } from "@/components/portals/portal-shell";
import { CookSchedule } from "@/components/portals/cook-schedule";
import { listCookSchedule } from "@/lib/database/cook-bookings";
import { requireCookSession } from "@/lib/supabase/cook-session";

export default async function CookDashboardPage() {
  const { supabase, userId, application } = await requireCookSession();
  const scheduleResult = await listCookSchedule(supabase, userId);

  if (scheduleResult.error) {
    throw new Error("Unable to load your cook schedule.", {
      cause: scheduleResult.error,
    });
  }

  return (
    <PortalShell kind="cook" section="dashboard">
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted-foreground">Welcome back,</p>
          <h2 className="mt-1 font-serif text-3xl">{application.full_name}</h2>
        </div>
        <Link
          href="/cook/schedule"
          className="text-primary inline-flex items-center gap-2 font-bold underline underline-offset-4"
        >
          Full schedule <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <section className="mt-8" aria-labelledby="upcoming-visits-title">
        <h2 id="upcoming-visits-title" className="font-serif text-2xl">
          Upcoming visits
        </h2>
        <CookSchedule bookings={scheduleResult.data ?? []} limit={3} />
      </section>
    </PortalShell>
  );
}
