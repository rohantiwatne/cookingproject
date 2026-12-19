import { z } from "zod";

export const customerLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .pipe(z.email("Enter a valid email address."))
    .transform((email) => email.toLowerCase()),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(128, "Password must be no more than 128 characters."),
});

export type CustomerLoginInput = z.infer<typeof customerLoginSchema>;
