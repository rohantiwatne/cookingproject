import { describe, expect, it } from "vitest";
import {
  groupActiveCooksByPostalCode,
  type ActiveCook,
} from "@/lib/database/cook-directory";

function cook(
  id: string,
  displayName: string,
  servicePostalCodes: string[],
): ActiveCook {
  return {
    id,
    display_name: displayName,
    supported_cuisines: ["North Indian"],
    can_cook_non_veg: true,
    service_postal_codes: servicePostalCodes,
  };
}

describe("groupActiveCooksByPostalCode", () => {
  it("counts each cook once per service PIN and includes them in every location", () => {
    const cooks = [
      cook("cook-1", "Anita", ["411003", "411001", "411001"]),
      cook("cook-2", "Beena", ["411001"]),
    ];

    expect(groupActiveCooksByPostalCode(cooks)).toEqual([
      {
        postalCode: "411001",
        cooks: [cooks[0], cooks[1]],
        readiness: {
          postalCode: "411001",
          activeCookCount: 2,
          nonVegCookCount: 2,
          cooksNeeded: 9,
          nonVegCooksNeeded: 1,
          isReady: false,
        },
      },
      {
        postalCode: "411003",
        cooks: [cooks[0]],
        readiness: {
          postalCode: "411003",
          activeCookCount: 1,
          nonVegCookCount: 1,
          cooksNeeded: 10,
          nonVegCooksNeeded: 2,
          isReady: false,
        },
      },
    ]);
  });

  it("keeps a cook visible when no service PIN is present", () => {
    expect(groupActiveCooksByPostalCode([cook("cook-1", "Anita", [])])).toEqual(
      [
        {
          postalCode: "Unassigned PIN code",
          cooks: [cook("cook-1", "Anita", [])],
          readiness: {
            postalCode: "Unassigned PIN code",
            activeCookCount: 1,
            nonVegCookCount: 1,
            cooksNeeded: 10,
            nonVegCooksNeeded: 2,
            isReady: false,
          },
        },
      ],
    );
  });
});
