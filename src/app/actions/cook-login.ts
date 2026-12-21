"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { customerLoginSchema } from "@/lib/validation/customer-login";

export type PortalLoginState = {
  message?: string;
  fieldErrors?: Partial<Record<"email" | "password", string[] | undefined>>;
};

export async function signInCook(
  _previousState: PortalLoginState,
  formData: FormData,
): Promise<PortalLoginState> {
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

  const supabase = await createClient();
  let result;

  try {
    result = await supabase.auth.signInWithPassword(parsed.data);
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
      return { message: "Confirm your email address before signing in." };
    }
    if (result.error.code === "over_request_rate_limit") {
      return { message: "Too many sign-in attempts. Wait a little and retry." };
    }
    return {
      message: "Email or password is incorrect. Check your details and retry.",
    };
  }

  if (!result.data.session) {
    return { message: "We couldn't start your session. Please try again." };
  }

  const { data: application, error } = await supabase
    .from("cook_applications")
    .select("status")
    .eq("user_id", result.data.user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to verify your cook application.", {
      cause: error,
    });
  }

  if (!application) {
    const { error: signOutError } = await supabase.auth.signOut({
      scope: "local",
    });
    if (signOutError) {
      throw new Error("Unable to close this non-cook session.", {
        cause: signOutError,
      });
    }
    return {
      message:
        "This account has no cook application. Use the customer sign-in or apply as a cook.",
    };
  }

  if (application.status === "approved") {
    redirect("/cook/dashboard");
  }

  redirect("/cook/application-status");
}
