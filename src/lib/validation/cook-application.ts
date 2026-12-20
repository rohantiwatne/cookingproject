import { z } from "zod";
import { phoneNumberSchema } from "@/lib/validation/phone-auth";

export const cookCuisines = [
  "North Indian",
  "South Indian",
  "Maharashtrian",
  "Gujarati",
  "Punjabi",
  "Bengali",
  "Other",
] as const;

export const cookWeekdays = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
] as const;

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time.");

export const cookApplicationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    phone: phoneNumberSchema,
    supportedCuisines: z
      .array(z.enum(cookCuisines))
      .min(1, "Choose at least one cuisine.")
      .refine((values) => new Set(values).size === values.length),
    canCookNonVeg: z.preprocess(
      (value) => value === "on" || value === true || value === "true",
      z.boolean(),
    ),
    servicePostalCodes: z
      .string()
      .trim()
      .transform((codes) =>
        codes
          .split(/[,\s]+/)
          .map((code) => code.trim())
          .filter(Boolean),
      )
      .pipe(
        z
          .array(z.string().regex(/^[0-9]{6}$/, "Enter six-digit PIN codes."))
          .min(1, "Enter at least one service PIN code.")
          .max(20, "Enter no more than 20 service PIN codes."),
      )
      .refine(
        (codes) => new Set(codes).size === codes.length,
        "Remove duplicate PIN codes.",
      ),
    availableWeekdays: z
      .array(z.coerce.number().int().min(1).max(7))
      .min(1, "Choose at least one available day.")
      .refine((days) => new Set(days).size === days.length),
    availableFrom: timeSchema,
    availableTo: timeSchema,
    experienceYears: z.preprocess(
      (value) => (value === "" || value === null ? undefined : Number(value)),
      z.number().int().min(0).max(60).optional(),
    ),
    bio: z
      .string()
      .trim()
      .max(1000, "Keep your introduction under 1,000 characters.")
      .transform((bio) => bio || null),
  })
  .superRefine(({ availableFrom, availableTo }, context) => {
    if (availableFrom >= availableTo) {
      context.addIssue({
        code: "custom",
        message: "Availability must end after it starts.",
        path: ["availableTo"],
      });
    }
  });

export type CookApplicationInput = z.infer<typeof cookApplicationSchema>;
