import { z } from "zod";

export const customerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter a name with at least 2 characters.")
    .max(100, "Your name must be 100 characters or fewer."),
});
