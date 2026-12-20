import { describe, expect, it } from "vitest";
import {
  customerPhoneRegistrationSchema,
  phoneOtpSchema,
  phoneNumberSchema,
} from "@/lib/validation/phone-auth";

describe("phoneNumberSchema", () => {
  it("normalizes Indian mobile input to E.164", () => {
    expect(phoneNumberSchema.parse(" 98765 43210 ")).toBe("+919876543210");
    expect(phoneNumberSchema.parse("+91 (98765) 43210")).toBe("+919876543210");
  });

  it("rejects invalid Indian mobile prefixes and incomplete numbers", () => {
    expect(phoneNumberSchema.safeParse("5876543210").success).toBe(false);
    expect(phoneNumberSchema.safeParse("+9198765432").success).toBe(false);
    expect(phoneNumberSchema.safeParse("+14155552671").success).toBe(false);
    expect(phoneNumberSchema.safeParse("not a phone").success).toBe(false);
  });

  it("requires a 6-digit numeric OTP and a valid phone", () => {
    expect(
      phoneOtpSchema.safeParse({
        phone: "9876543210",
        token: "123456",
      }).success,
    ).toBe(true);
    expect(
      phoneOtpSchema.safeParse({
        phone: "9876543210",
        token: "12a456",
      }).success,
    ).toBe(false);
  });

  it("requires a valid name for customer OTP registration", () => {
    expect(
      customerPhoneRegistrationSchema.safeParse({
        fullName: "Asha Rao",
        phone: "9876543210",
      }).success,
    ).toBe(true);
    expect(
      customerPhoneRegistrationSchema.safeParse({
        fullName: "A",
        phone: "9876543210",
      }).success,
    ).toBe(false);
  });
});
