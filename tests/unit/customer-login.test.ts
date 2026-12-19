import { describe, expect, it } from "vitest";
import { customerLoginSchema } from "@/lib/validation/customer-login";

describe("customerLoginSchema", () => {
  it("trims and normalizes the email", () => {
    expect(
      customerLoginSchema.parse({
        email: "  ASHA@example.com ",
        password: "mysecurepassword",
      }),
    ).toEqual({
      email: "asha@example.com",
      password: "mysecurepassword",
    });
  });

  it("rejects a missing password", () => {
    expect(
      customerLoginSchema.safeParse({
        email: "asha@example.com",
        password: "",
      }).success,
    ).toBe(false);
  });
});
