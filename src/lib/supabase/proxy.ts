import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { validateEnvironment } from "@/lib/validation/environment";

function preventCaching(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export async function updateSession(request: NextRequest) {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  } = validateEnvironment();

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Start local Supabase and set the NEXT_PUBLIC_SUPABASE_* variables in .env.local.",
    );
  }

  let response = preventCaching(NextResponse.next({ request }));
  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = preventCaching(NextResponse.next({ request }));
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  let claimsResult;
  try {
    claimsResult = await supabase.auth.getClaims();
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AuthRetryableFetchError")
    ) {
      throw new Error(
        "Unable to verify the customer session with Supabase. Check that the local services are running.",
        { cause: error },
      );
    }
    throw error;
  }

  if (
    claimsResult.error instanceof TypeError ||
    claimsResult.error?.name === "AuthRetryableFetchError"
  ) {
    throw new Error(
      "Unable to verify the customer session with Supabase. Check that the local services are running.",
      { cause: claimsResult.error },
    );
  }

  if (!claimsResult.error && claimsResult.data?.claims) {
    return response;
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.search = "";
  const redirectResponse = preventCaching(NextResponse.redirect(loginUrl));
  response.cookies
    .getAll()
    .forEach((cookie) => redirectResponse.cookies.set(cookie));

  return redirectResponse;
}
