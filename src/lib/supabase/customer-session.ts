import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireCustomerSession() {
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

  const userId = claimsResult.data?.claims?.sub;
  if (typeof userId !== "string") {
    redirect("/login");
  }

  const { data: customerProfile, error: profileError } = await supabase
    .from("customer_profiles")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to verify your customer account.", {
      cause: profileError,
    });
  }
  if (!customerProfile) redirect("/login?access=denied");

  return { supabase, userId };
}
