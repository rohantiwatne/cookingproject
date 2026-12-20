import Link from "next/link";
import { PortalShell } from "@/components/portals/portal-shell";
import {
  groupActiveCooksByPostalCode,
  listActiveCooks,
} from "@/lib/database/cook-directory";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function AdminCookDirectory({
  admin,
}: {
  admin: SupabaseClient<Database>;
}) {
  const cooksResult = await listActiveCooks(admin);

  if (cooksResult.error) {
    throw new Error("Unable to load approved cooks.", {
      cause: cooksResult.error,
    });
  }

  const cooks = cooksResult.data ?? [];
  const locationGroups = groupActiveCooksByPostalCode(cooks);

  return (
    <PortalShell kind="admin" section="cooks">
      <div className="mt-8">
        <p className="font-semibold">
          {cooks.length} approved {cooks.length === 1 ? "cook" : "cooks"}
        </p>
        <p className="text-muted-foreground mt-2 max-w-2xl leading-relaxed">
          Cooks are grouped by their service PIN codes. A cook serving multiple
          PIN codes appears in each location group, so location counts can
          overlap; the total above counts each active cook once.
        </p>
      </div>

      {locationGroups.length === 0 ? (
        <div className="border-border bg-background mt-8 rounded-2xl border border-dashed p-6">
          <p className="font-semibold">No approved cooks yet</p>
          <p className="text-muted-foreground mt-2 leading-relaxed">
            Approved cook profiles will appear here, grouped by the service
            areas they cover.
          </p>
          <Link
            href="/admin/cook-verification"
            className="bg-primary text-on-primary mt-5 inline-flex rounded-full px-5 py-3 font-bold"
          >
            Review cook applications
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {locationGroups.map((group) => (
            <section
              key={group.postalCode}
              aria-labelledby={`cook-location-${group.postalCode}`}
            >
              <div className="border-border flex flex-wrap items-baseline justify-between gap-3 border-b pb-3">
                <h2
                  id={`cook-location-${group.postalCode}`}
                  className="text-lg font-semibold"
                >
                  {group.postalCode === "Unassigned PIN code"
                    ? group.postalCode
                    : `PIN code ${group.postalCode}`}
                </h2>
                <p className="text-muted-foreground text-sm">
                  <span className="text-foreground font-semibold tabular-nums">
                    {group.cooks.length}
                  </span>{" "}
                  {group.cooks.length === 1 ? "cook" : "cooks"}
                </p>
              </div>
              <div
                className={`mt-3 rounded-xl px-4 py-3 text-sm ${
                  group.readiness.isReady
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                <p className="font-bold">
                  {group.readiness.isReady
                    ? "Bookings enabled"
                    : "Bookings waiting for launch criteria"}
                </p>
                {!group.readiness.isReady && (
                  <p className="mt-1 leading-relaxed">
                    Needs {group.readiness.cooksNeeded} more approved{" "}
                    {group.readiness.cooksNeeded === 1 ? "cook" : "cooks"} and{" "}
                    {group.readiness.nonVegCooksNeeded} more non-veg{" "}
                    {group.readiness.nonVegCooksNeeded === 1 ? "cook" : "cooks"}
                    .
                  </p>
                )}
              </div>
              <ul className="divide-border divide-y">
                {group.cooks.map((cook) => (
                  <li
                    key={cook.id}
                    className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <p className="font-semibold">{cook.display_name}</p>
                    <p className="text-muted-foreground text-sm">
                      {cook.supported_cuisines.length > 0
                        ? cook.supported_cuisines.join(", ")
                        : "No cuisines listed"}
                      {" · "}
                      {cook.can_cook_non_veg ? "Veg and non-veg" : "Vegetarian"}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
