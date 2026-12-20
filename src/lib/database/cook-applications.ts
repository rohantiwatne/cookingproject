import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CookApplication =
  Database["public"]["Tables"]["cook_applications"]["Row"];

export function listPendingCookApplications(
  supabase: SupabaseClient<Database>,
) {
  return supabase
    .from("cook_applications")
    .select(
      "user_id, full_name, email, email_verified_at, phone, phone_verified_at, supported_cuisines, can_cook_non_veg, service_postal_codes, available_weekdays, available_from, available_to, experience_years, bio, status, rejection_reason, created_at, reviewed_at, reviewed_by",
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true });
}

export function listCookApplications(
  supabase: SupabaseClient<Database>,
  userId: string,
) {
  return supabase
    .from("cook_applications")
    .select("user_id, full_name, status, rejection_reason")
    .eq("user_id", userId)
    .maybeSingle();
}
