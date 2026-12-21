"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/supabase/admin-session";

export type PayoutSettingsState = {
  status?: "success" | "error";
  message?: string;
  percentage?: number;
};

const payoutSchema = z.coerce
  .number()
  .min(0, "Use 0% or higher.")
  .max(100, "Use 100% or lower.");

export async function updateCookPayoutPercentage(
  _previousState: PayoutSettingsState,
  formData: FormData,
): Promise<PayoutSettingsState> {
  const parsed = payoutSchema.safeParse(formData.get("percentage"));
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Enter a valid percentage.",
    };
  }

  const { admin, userId } = await requireAdminSession();
  const { data, error } = await admin.rpc("update_cook_payout_percentage", {
    p_percentage: parsed.data,
    p_updated_by: userId,
  });

  if (error) {
    return {
      status: "error",
      message: "We couldn't update the cook payout percentage. Please retry.",
    };
  }

  revalidatePath("/admin/payments");
  revalidatePath("/cook/earnings");
  return {
    status: "success",
    message: `Cook payout updated to ${data}% for completed visits.`,
    percentage: data,
  };
}
