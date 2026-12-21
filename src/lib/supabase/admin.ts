import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { validateEnvironment } from "@/lib/validation/environment";
import type { Database } from "@/types/database";

export function createAdminClient() {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  } = validateEnvironment();

  if (!url || !serviceKey) {
    throw new Error(
      "Admin database access requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createSupabaseClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
