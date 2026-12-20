import { describe, expect, it } from "vitest";
import { cookApplicationSchema } from "@/lib/validation/cook-application";

const validApplication = {
  fullName: "Asha Cook",
  phone: "+91 98765-43210",
  supportedCuisines: ["North Indian", "Gujarati"],
  canCookNonVeg: "on",
  servicePostalCodes: "411001, 411002",
  availableWeekdays: ["1", "3", "5"],
  availableFrom: "09:00",
  availableTo: "17:00",
  experienceYears: "",
  bio: "",
};

describe("cookApplicationSchema", () => {
  it("normalizes the mobile number and splits service PIN codes", () => {
    const result = cookApplicationSchema.safeParse(validApplication);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.phone).toBe("+919876543210");
    expect(result.data.servicePostalCodes).toEqual(["411001", "411002"]);
    expect(result.data.availableWeekdays).toEqual([1, 3, 5]);
    expect(result.data.canCookNonVeg).toBe(true);
    expect(result.data.experienceYears).toBeUndefined();
    expect(result.data.bio).toBeNull();
  });

  it("rejects invalid PIN codes, duplicate days, missing cuisines, and reversed availability", () => {
    expect(
      cookApplicationSchema.safeParse({
        ...validApplication,
        servicePostalCodes: "411001, 41100",
      }).success,
    ).toBe(false);
    expect(
      cookApplicationSchema.safeParse({
        ...validApplication,
        availableWeekdays: ["1", "1"],
      }).success,
    ).toBe(false);
    expect(
      cookApplicationSchema.safeParse({
        ...validApplication,
        supportedCuisines: [],
      }).success,
    ).toBe(false);
    expect(
      cookApplicationSchema.safeParse({
        ...validApplication,
        availableFrom: "17:00",
        availableTo: "09:00",
      }).success,
    ).toBe(false);
  });
});
