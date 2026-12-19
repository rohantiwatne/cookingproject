import { describe, expect, it } from "vitest";
import { customerRegistrationSchema } from "@/lib/validation/customer-registration";

describe("customerRegistrationSchema", () => {
  it("trims the name and normalizes the email", () => {
    expect(
      customerRegistrationSchema.parse({
        fullName: "  Asha Rao  ",
        email: "  ASHA@example.com ",
        password: "mysecurepassword",
        confirmPassword: "mysecurepassword",
      }),
    ).toMatchObject({
      fullName: "Asha Rao",
      email: "asha@example.com",
    });
  });

  it("rejects passwords shorter than eight characters", () => {
    expect(
      customerRegistrationSchema.safeParse({
        fullName: "Asha Rao",
        email: "asha@example.com",
        password: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);
  });

  it("rejects mismatched password confirmation", () => {
    expect(
      customerRegistrationSchema.safeParse({
        fullName: "Asha Rao",
        email: "asha@example.com",
        password: "mysecurepassword",
        confirmPassword: "differentpassword",
      }).success,
    ).toBe(false);
  });
});
