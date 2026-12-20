"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { cookApplicationSchema } from "@/lib/validation/cook-application";
import { isAdminPhone } from "@/lib/validation/admin-phone";
import {
  customerPhoneRegistrationSchema,
  phoneNumberSchema,
  phoneOtpSchema,
} from "@/lib/validation/phone-auth";
import { createClient } from "@/lib/supabase/server";

const roleSchema = z.enum(["customer", "cook", "admin"]);
const flowSchema = z.enum(["login", "register"]);

export type PhoneAuthState = {
  status?: "sent" | "error" | "success";
  phone?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  formKey?: number;
  formValues?: Record<string, string[]>;
  redirectTo?: "/customer/profile" | "/customer/dashboard";
};

function isRetryableAuthError(error: unknown) {
  return (
    error instanceof TypeError ||
    (error instanceof Error && error.name === "AuthRetryableFetchError")
  );
}

function authUnavailableState(): PhoneAuthState {
  return {
    status: "error",
    message:
      "Could not reach Supabase. Check that the services and WhatsApp delivery are configured, then try again.",
  };
}

function authRateLimitState(): PhoneAuthState {
  return {
    status: "error",
    message: "Too many code requests. Wait a little before trying again.",
  };
}

function authRequestErrorState(error: { code?: string }): PhoneAuthState {
  if (
    error.code === "over_request_rate_limit" ||
    error.code === "over_sms_send_rate_limit"
  ) {
    return authRateLimitState();
  }

  return {
    status: "error",
    message:
      "We couldn't send a WhatsApp code to that number. Check it and try again, or use the existing-account sign-in option.",
  };
}

export async function sendPhoneOtp(
  roleInput: unknown,
  flowInput: unknown,
  _previousState: PhoneAuthState,
  formData: FormData,
): Promise<PhoneAuthState> {
  const parsedRole = roleSchema.safeParse(roleInput);
  const parsedFlow = flowSchema.safeParse(flowInput);
  if (!parsedRole.success || !parsedFlow.success) {
    return { status: "error", message: "This sign-in request is invalid." };
  }

  const role = parsedRole.data;
  const flow = parsedFlow.data;
  if (role === "admin" && flow === "register") {
    return { status: "error", message: "Admin accounts cannot self-register." };
  }

  let phone: string;
  let metadata: Record<string, unknown> | undefined;

  if (flow === "register" && role === "customer") {
    const parsed = customerPhoneRegistrationSchema.safeParse({
      fullName: formData.get("fullName"),
      phone: formData.get("phone"),
    });
    if (!parsed.success) {
      return {
        status: "error",
        message: "Check the highlighted fields and try again.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    phone = parsed.data.phone;
    metadata = {
      account_type: "customer",
      full_name: parsed.data.fullName,
    };
  } else if (flow === "register" && role === "cook") {
    const parsed = cookApplicationSchema.safeParse({
      fullName: formData.get("fullName"),
      phone: formData.get("phone"),
      supportedCuisines: formData.getAll("supportedCuisines"),
      canCookNonVeg: formData.get("canCookNonVeg"),
      servicePostalCodes: formData.get("servicePostalCodes"),
      availableWeekdays: formData.getAll("availableWeekdays"),
      availableFrom: formData.get("availableFrom"),
      availableTo: formData.get("availableTo"),
      experienceYears: formData.get("experienceYears"),
      bio: formData.get("bio") ?? "",
    });
    if (!parsed.success) {
      return {
        status: "error",
        message: "Check the highlighted fields and try again.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    phone = parsed.data.phone;
    metadata = {
      account_type: "cook",
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      supported_cuisines: parsed.data.supportedCuisines,
      can_cook_non_veg: parsed.data.canCookNonVeg,
      service_postal_codes: parsed.data.servicePostalCodes,
      available_weekdays: parsed.data.availableWeekdays,
      available_from: parsed.data.availableFrom,
      available_to: parsed.data.availableTo,
      experience_years: parsed.data.experienceYears ?? null,
      bio: parsed.data.bio,
    };
  } else {
    const parsed = phoneNumberSchema.safeParse(formData.get("phone"));
    if (!parsed.success) {
      return {
        status: "error",
        message: "Enter a valid phone number.",
        fieldErrors: {
          phone: parsed.error.issues.map((issue) => issue.message),
        },
      };
    }
    phone = parsed.data;
  }

  if (role === "admin" && !isAdminPhone(phone)) {
    return {
      status: "error",
      message:
        "We couldn't send a code to that number. Check the number or use the existing admin sign-in option.",
    };
  }

  const supabase = await createClient();
  let result;
  try {
    result = await supabase.auth.signInWithOtp({
      phone,
      options: {
        shouldCreateUser: flow === "register",
        ...(metadata ? { data: metadata } : {}),
      },
    });
  } catch (error) {
    if (isRetryableAuthError(error)) return authUnavailableState();
    throw error;
  }

  if (result.error) return authRequestErrorState(result.error);

  return {
    status: "sent",
    phone,
    message: `We sent a 6-digit WhatsApp code to ${phone}.`,
  };
}

export async function resendPhoneOtp(
  roleInput: unknown,
  _previousState: PhoneAuthState,
  formData: FormData,
): Promise<PhoneAuthState> {
  const parsedRole = roleSchema.safeParse(roleInput);
  const parsedPhone = phoneNumberSchema.safeParse(formData.get("phone"));
  if (!parsedRole.success || !parsedPhone.success) {
    return {
      status: "error",
      message: "Enter a valid phone number before requesting another code.",
    };
  }

  if (parsedRole.data === "admin" && !isAdminPhone(parsedPhone.data)) {
    return {
      status: "error",
      message: "We couldn't send a code to that number.",
    };
  }

  const supabase = await createClient();
  let result;
  try {
    result = await supabase.auth.signInWithOtp({
      phone: parsedPhone.data,
      options: { shouldCreateUser: false },
    });
  } catch (error) {
    if (isRetryableAuthError(error)) return authUnavailableState();
    throw error;
  }

  if (result.error) return authRequestErrorState(result.error);

  return {
    status: "sent",
    phone: parsedPhone.data,
    message: `We sent another WhatsApp code to ${parsedPhone.data}.`,
  };
}

async function closeUnauthorizedSession(
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    throw new Error("Unable to close this unauthorized session.", {
      cause: error,
    });
  }
}

export async function verifyPhoneOtp(
  roleInput: unknown,
  flowInput: unknown,
  _previousState: PhoneAuthState,
  formData: FormData,
): Promise<PhoneAuthState> {
  const parsedRole = roleSchema.safeParse(roleInput);
  const parsedFlow = flowSchema.safeParse(flowInput);
  const parsedOtp = phoneOtpSchema.safeParse({
    phone: formData.get("phone"),
    token: formData.get("token"),
  });
  if (!parsedRole.success || !parsedFlow.success || !parsedOtp.success) {
    return {
      status: "error",
      message: "Enter the 6-digit code sent to your WhatsApp.",
      fieldErrors: parsedOtp.success
        ? undefined
        : parsedOtp.error.flatten().fieldErrors,
    };
  }

  const role = parsedRole.data;
  if (role === "admin" && parsedFlow.data === "register") {
    return { status: "error", message: "Admin accounts cannot self-register." };
  }
  const supabase = await createClient();
  let result;
  try {
    result = await supabase.auth.verifyOtp({
      phone: parsedOtp.data.phone,
      token: parsedOtp.data.token,
      type: "sms",
    });
  } catch (error) {
    if (isRetryableAuthError(error)) return authUnavailableState();
    throw error;
  }

  if (result.error) {
    return {
      status: "error",
      message:
        result.error.code === "over_request_rate_limit"
          ? "Too many code attempts. Wait a little before trying again."
          : "That code is invalid or has expired. Request a new one and try again.",
    };
  }

  if (!result.data.session || !result.data.user) {
    return {
      status: "error",
      message:
        "We couldn't start your session. Request a new code and try again.",
    };
  }

  if (role === "customer") {
    const { data: profile, error } = await supabase
      .from("customer_profiles")
      .select("user_id")
      .eq("user_id", result.data.user.id)
      .maybeSingle();
    if (error) {
      throw new Error("Unable to verify your customer account.", {
        cause: error,
      });
    }
    if (!profile) {
      await closeUnauthorizedSession(supabase);
      return {
        status: "error",
        message:
          "This number is not linked to a customer account. Use the customer registration page or existing-account sign-in.",
      };
    }
    return {
      status: "success",
      message: "Your phone number is verified.",
      redirectTo:
        parsedFlow.data === "register"
          ? "/customer/profile"
          : "/customer/dashboard",
    };
  }

  if (role === "cook") {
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
      await closeUnauthorizedSession(supabase);
      return {
        status: "error",
        message:
          "This number is not linked to a cook account. Apply as a cook or use existing-account sign-in.",
      };
    }
    redirect(
      application.status === "approved"
        ? "/cook/dashboard"
        : "/cook/application-status",
    );
  }

  if (!isAdminPhone(result.data.user.phone)) {
    await closeUnauthorizedSession(supabase);
    return {
      status: "error",
      message:
        "This number is not on the admin allowlist. Use the existing admin sign-in option or contact an administrator.",
    };
  }

  redirect("/admin/cook-verification");
}
