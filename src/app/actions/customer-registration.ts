"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validateEnvironment } from "@/lib/validation/environment";
import { customerRegistrationSchema } from "@/lib/validation/customer-registration";

export type CustomerRegistrationState = {
  status?: "error" | "success";
  message?: string;
  fieldErrors?: Partial<
    Record<
      "fullName" | "email" | "password" | "confirmPassword",
      string[] | undefined
    >
  >;
};

export async function registerCustomer(
  _previousState: CustomerRegistrationState,
  formData: FormData,
): Promise<CustomerRegistrationState> {
  const parsed = customerRegistrationSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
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
      status: "error",
      message:
        "Account creation needs local Supabase. Start it and add its URL and anon key to .env.local.",
    };
  }

  const supabase = await createClient();
  let result;

  try {
    result = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          account_type: "customer",
        },
      },
    });
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "AuthRetryableFetchError")
    ) {
      return {
        status: "error",
        message:
          "Could not reach local Supabase. Check that Docker and the Supabase services are running, then try again.",
      };
    }
    throw error;
  }

  if (result.error) {
    const message =
      result.error.code === "weak_password"
        ? "Choose a stronger password and try again."
        : result.error.code === "over_email_send_rate_limit"
          ? "Too many sign-up attempts. Wait a little and try again."
          : "We couldn't create your account. If you already registered, try signing in.";

    return { status: "error", message };
  }

  if (result.data.session) {
    redirect("/customer/dashboard");
  }

  return {
    status: "success",
    message:
      "Your account is nearly ready. Check your email for a confirmation link to finish signing up.",
  };
}
