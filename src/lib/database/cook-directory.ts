import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { calculateServiceAreaReadiness } from "@/lib/service-area-readiness";

export type ActiveCook = Pick<
  Database["public"]["Tables"]["cook_profiles"]["Row"],
  | "id"
  | "display_name"
  | "supported_cuisines"
  | "can_cook_non_veg"
  | "service_postal_codes"
>;

export type CookLocationGroup = {
  postalCode: string;
  cooks: ActiveCook[];
  readiness: ReturnType<typeof calculateServiceAreaReadiness>;
};

export function listActiveCooks(supabase: SupabaseClient<Database>) {
  return supabase
    .from("cook_profiles")
    .select(
      "id, display_name, supported_cuisines, can_cook_non_veg, service_postal_codes",
    )
    .eq("is_active", true)
    .order("display_name", { ascending: true });
}

export function groupActiveCooksByPostalCode(
  cooks: readonly ActiveCook[],
): CookLocationGroup[] {
  const groups = new Map<string, Map<string, ActiveCook>>();

  for (const cook of cooks) {
    const postalCodes = [
      ...new Set(
        cook.service_postal_codes
          .map((postalCode) => postalCode.trim())
          .filter(Boolean),
      ),
    ];

    for (const postalCode of postalCodes.length
      ? postalCodes
      : ["Unassigned PIN code"]) {
      const group = groups.get(postalCode) ?? new Map<string, ActiveCook>();
      group.set(cook.id, cook);
      groups.set(postalCode, group);
    }
  }

  return [...groups.entries()]
    .map(([postalCode, group]) => ({
      postalCode,
      cooks: [...group.values()].sort((a, b) =>
        a.display_name.localeCompare(b.display_name),
      ),
      readiness: calculateServiceAreaReadiness(
        postalCode,
        group.size,
        [...group.values()].filter((cook) => cook.can_cook_non_veg).length,
      ),
    }))
    .sort((a, b) =>
      a.postalCode.localeCompare(b.postalCode, "en", { numeric: true }),
    );
}
