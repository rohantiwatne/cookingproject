import { z } from "zod";

export const customerRegistrationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z
      .string()
      .trim()
      .pipe(z.email("Enter a valid email address."))
      .transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(128, "Use no more than 128 characters."),
    confirmPassword: z.string(),
  })
  .superRefine(({ password, confirmPassword }, context) => {
    if (password !== confirmPassword) {
      context.addIssue({
        code: "custom",
        message: "Passwords do not match.",
        path: ["confirmPassword"],
      });
    }
  });

export type CustomerRegistrationInput = z.infer<
  typeof customerRegistrationSchema
>;
