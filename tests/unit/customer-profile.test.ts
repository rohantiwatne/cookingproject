import { describe, expect, it } from "vitest";
import { customerProfileSchema } from "@/lib/validation/customer-profile";

describe("customerProfileSchema", () => {
  it("trims a valid name", () => {
    expect(customerProfileSchema.parse({ fullName: "  Asha Rao  " })).toEqual({
      fullName: "Asha Rao",
    });
  });

  it("rejects names outside the profile column limits", () => {
    expect(customerProfileSchema.safeParse({ fullName: "A" }).success).toBe(
      false,
    );
    expect(
      customerProfileSchema.safeParse({ fullName: "A".repeat(101) }).success,
    ).toBe(false);
  });
});
