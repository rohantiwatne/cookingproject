"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { customerProfileSchema } from "@/lib/validation/customer-profile";

export type CustomerProfileState = {
  status?: "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"fullName", string[] | undefined>>;
};

export async function updateCustomerProfile(
  _previousState: CustomerProfileState,
  formData: FormData,
): Promise<CustomerProfileState> {
  const parsed = customerProfileSchema.safeParse({
    fullName: formData.get("fullName"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check your name and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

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

  const { data: updatedProfile, error } = await supabase
    .from("customer_profiles")
    .update({ full_name: parsed.data.fullName })
    .eq("user_id", userId)
    .select("user_id")
    .maybeSingle();

  if (error) {
    throw new Error("Unable to save your customer profile.", { cause: error });
  }

  if (!updatedProfile) {
    return {
      status: "error",
      message:
        "We couldn't find a customer profile to update. Sign out and sign in again.",
    };
  }

  revalidatePath("/customer/profile");
  return { status: "success", message: "Your profile has been saved." };
}
