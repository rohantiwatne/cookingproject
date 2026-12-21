import { describe, expect, it } from "vitest";
import { customerAddressSchema } from "@/lib/validation/customer-address";

const validAddress = {
  label: "Home",
  addressLine1: "Flat 5, Building A",
  addressLine2: "",
  landmark: "",
  city: "Pune",
  state: "Maharashtra",
  postalCode: "411001",
};

describe("customerAddressSchema", () => {
  it("trims fields and converts blank optional details to null", () => {
    expect(
      customerAddressSchema.parse({
        ...validAddress,
        label: "  Home  ",
        addressLine2: "  ",
      }),
    ).toMatchObject({
      label: "Home",
      addressLine2: null,
      landmark: null,
    });
  });

  it("rejects PIN codes that are not exactly six digits", () => {
    expect(
      customerAddressSchema.safeParse({
        ...validAddress,
        postalCode: "41100",
      }).success,
    ).toBe(false);
    expect(
      customerAddressSchema.safeParse({
        ...validAddress,
        postalCode: "41100A",
      }).success,
    ).toBe(false);
  });
});
