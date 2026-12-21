import { createClient } from "@/lib/supabase/server";
import { serviceAreaRecordSchema } from "@/lib/validation/service-area";

export async function listServiceAreas() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_areas")
    .select("id, name, city, state, postal_codes, is_active, created_at")
    .eq("is_active", true)
    .order("name");

  if (error) throw new Error("Unable to load service areas.", { cause: error });

  return serviceAreaRecordSchema.array().parse(data ?? []);
}
