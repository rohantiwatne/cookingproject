"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateEnvironment } from "@/lib/validation/environment";
import { customerLoginSchema } from "@/lib/validation/customer-login";

export type CustomerLoginState = {
  message?: string;
  fieldErrors?: Partial<Record<"email" | "password", string[] | undefined>>;
};

export async function signInCustomer(
  _previousState: CustomerLoginState,
  formData: FormData,
): Promise<CustomerLoginState> {
  const parsed = customerLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      message: "Check the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const environment = validateEnvironment();
  if (
    !environment.NEXT_PUBLIC_SUPABASE_URL ||
    !environment.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return {
      message:
        "Sign-in needs local Supabase. Start it and add its URL and anon key to .env.local.",
    };
  }

  const supabase = await createClient();
  let result;

  try {
    result = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AuthRetryableFetchError")
    ) {
      return {
        message:
          "Could not reach local Supabase. Check that Docker and the Supabase services are running, then try again.",
      };
    }
    throw error;
  }

  if (result.error) {
    if (result.error.code === "email_not_confirmed") {
      return {
        message: "Confirm your email address before signing in.",
      };
    }

    if (result.error.code === "over_request_rate_limit") {
      return {
        message: "Too many sign-in attempts. Wait a little and try again.",
      };
    }

    return {
      message: "Email or password is incorrect. Check your details and retry.",
    };
  }

  if (!result.data.session) {
    return {
      message: "We couldn't start your session. Please try signing in again.",
    };
  }

  const { data: customerProfile, error: profileError } = await supabase
    .from("customer_profiles")
    .select("user_id")
    .eq("user_id", result.data.user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to verify your customer account.", {
      cause: profileError,
    });
  }

  if (!customerProfile) {
    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });
    if (signOutError) {
      throw new Error("Unable to close this non-customer session.", {
        cause: signOutError,
      });
    }
    return {
      message:
        "This account is not a customer account. Use the sign-in page for your portal.",
    };
  }

  redirect("/customer/dashboard");
}
