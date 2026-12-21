import { z } from "zod";

export function normalizePhoneNumber(value: string) {
  const compact = value.trim().replace(/[\s()-]/g, "");

  if (/^[6-9]\d{9}$/.test(compact)) return `+91${compact}`;
  if (/^91[6-9]\d{9}$/.test(compact)) return `+${compact}`;
  if (/^0[6-9]\d{9}$/.test(compact)) return `+91${compact.slice(1)}`;

  return compact;
}

export const phoneNumberSchema = z
  .string()
  .trim()
  .transform(normalizePhoneNumber)
  .pipe(
    z
      .string()
      .regex(/^\+91[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  );

export const phoneOtpSchema = z.object({
  phone: phoneNumberSchema,
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code."),
});

export const customerPhoneRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100),
  phone: phoneNumberSchema,
});
