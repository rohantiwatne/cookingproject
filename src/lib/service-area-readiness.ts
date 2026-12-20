import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export const MINIMUM_COOKS_FOR_BOOKING = 11;
export const MINIMUM_NON_VEG_COOKS_FOR_BOOKING = 3;

export type ServiceAreaReadiness = {
  postalCode: string;
  activeCookCount: number;
  nonVegCookCount: number;
  cooksNeeded: number;
  nonVegCooksNeeded: number;
  isReady: boolean;
};

export function calculateServiceAreaReadiness(
  postalCode: string,
  activeCookCount: number,
  nonVegCookCount: number,
): ServiceAreaReadiness {
  const cooksNeeded = Math.max(MINIMUM_COOKS_FOR_BOOKING - activeCookCount, 0);
  const nonVegCooksNeeded = Math.max(
    MINIMUM_NON_VEG_COOKS_FOR_BOOKING - nonVegCookCount,
    0,
  );

  return {
    postalCode,
    activeCookCount,
    nonVegCookCount,
    cooksNeeded,
    nonVegCooksNeeded,
    isReady: cooksNeeded === 0 && nonVegCooksNeeded === 0,
  };
}

export async function getServiceAreaReadiness(
  supabase: SupabaseClient<Database>,
  postalCode: string,
) {
  const result = await supabase
    .from("cook_profiles")
    .select("id, can_cook_non_veg")
    .eq("is_active", true)
    .contains("service_postal_codes", [postalCode]);

  if (result.error) {
    return { data: null, error: result.error };
  }

  const cooks = result.data ?? [];
  return {
    data: calculateServiceAreaReadiness(
      postalCode,
      cooks.length,
      cooks.filter((cook) => cook.can_cook_non_veg).length,
    ),
    error: null,
  };
}
