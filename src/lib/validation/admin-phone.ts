import { validateEnvironment } from "@/lib/validation/environment";
import { phoneNumberSchema } from "@/lib/validation/phone-auth";

export function isAdminPhone(phone: string | null | undefined) {
  if (!phone) return false;

  const parsedPhone = phoneNumberSchema.safeParse(phone);
  if (!parsedPhone.success) return false;

  const configuredPhones = validateEnvironment()
    .ADMIN_PHONES?.split(",")
    .map((value) => phoneNumberSchema.safeParse(value.trim()))
    .filter((result) => result.success)
    .map((result) => result.data);

  return configuredPhones?.includes(parsedPhone.data) ?? false;
}
