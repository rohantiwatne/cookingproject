"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOutCustomer() {
  const supabase = await createClient();
  let claimsResult;

  try {
    claimsResult = await supabase.auth.getClaims();
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AuthRetryableFetchError")
    ) {
      throw new Error(
        "Unable to verify your session with Supabase. Check that the local services are running.",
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
      "Unable to verify your session with Supabase. Check that the local services are running.",
      { cause: claimsResult.error },
    );
  }

  if (!claimsResult.data?.claims) {
    redirect("/login");
  }

  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    throw new Error(
      "Unable to complete sign-out. Check your connection and try again.",
      { cause: error },
    );
  }

  redirect("/login");
}
