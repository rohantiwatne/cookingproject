import { afterEach, describe, expect, it } from "vitest";
import { isAdminPhone } from "@/lib/validation/admin-phone";

const originalAdminPhones = process.env.ADMIN_PHONES;

afterEach(() => {
  if (originalAdminPhones === undefined) {
    delete process.env.ADMIN_PHONES;
  } else {
    process.env.ADMIN_PHONES = originalAdminPhones;
  }
});

describe("isAdminPhone", () => {
  it("matches normalized numbers against the server-side allowlist", () => {
    process.env.ADMIN_PHONES = "+919876543210, invalid-number";

    expect(isAdminPhone("98765 43210")).toBe(true);
    expect(isAdminPhone("+919876543211")).toBe(false);
    expect(isAdminPhone("not a phone")).toBe(false);
  });
});
