"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/supabase/admin-session";

export type CookApplicationDecisionState = {
  message?: string;
};

const decisionSchema = z.object({
  userId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  rejectionReason: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .optional(),
});

export async function decideCookApplication(
  _previousState: CookApplicationDecisionState,
  formData: FormData,
): Promise<CookApplicationDecisionState> {
  const parsed = decisionSchema.safeParse({
    userId: formData.get("userId"),
    decision: formData.get("decision"),
    rejectionReason: formData.get("rejectionReason") ?? "",
  });

  if (!parsed.success) {
    return { message: "The decision is invalid. Refresh and try again." };
  }

  const { admin, userId: reviewerId } = await requireAdminSession();
  const { error } = await admin.rpc("review_cook_application", {
    p_user_id: parsed.data.userId,
    p_decision: parsed.data.decision,
    p_reviewer_id: reviewerId,
    p_rejection_reason: parsed.data.rejectionReason || null,
  });

  if (error) {
    if (error.message.includes("Pending cook application not found")) {
      return {
        message:
          "This application has already been reviewed. Refresh the list to see the latest requests.",
      };
    }
    if (error.message.includes("Cook email must be confirmed")) {
      return {
        message:
          "The cook must confirm their phone or email before this application can be approved.",
      };
    }
    if (error.message.includes("Cook email or phone must be confirmed")) {
      return {
        message:
          "The cook must confirm their phone or email before this application can be approved.",
      };
    }
    throw new Error("Unable to review this cook application.", {
      cause: error,
    });
  }

  revalidatePath("/admin/cook-verification");
  revalidatePath("/cook/application-status");
  return {};
}
