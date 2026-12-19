import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { validateEnvironment } from "@/lib/validation/environment";

export async function createClient() {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  } = validateEnvironment();
  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Start local Supabase and set the NEXT_PUBLIC_SUPABASE_* variables in .env.local.",
    );
  }

  const cookieStore = await cookies();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components cannot write cookies; Route Handlers can.
        }
      },
    },
  });
}
