import { describe, expect, it } from "vitest";
import { serviceAreaSchema } from "@/lib/validation/service-area";

describe("serviceAreaSchema", () => {
  it("accepts a valid Pune service area", () => {
    expect(
      serviceAreaSchema.safeParse({
        name: "Pune Central",
        city: "Pune",
        state: "Maharashtra",
        postal_codes: ["411001", "411004"],
        is_active: true,
      }).success,
    ).toBe(true);
  });

  it("rejects malformed postal codes", () => {
    expect(
      serviceAreaSchema.safeParse({
        name: "Pune Central",
        city: "Pune",
        state: "Maharashtra",
        postal_codes: ["41100"],
        is_active: true,
      }).success,
    ).toBe(false);
  });
});
