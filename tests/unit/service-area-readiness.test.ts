import { describe, expect, it } from "vitest";
import { calculateServiceAreaReadiness } from "@/lib/service-area-readiness";

describe("service area booking readiness", () => {
  it("requires more than 10 active cooks and at least 3 non-veg cooks", () => {
    expect(calculateServiceAreaReadiness("411001", 10, 3).isReady).toBe(false);
    expect(calculateServiceAreaReadiness("411001", 11, 2).isReady).toBe(false);
    expect(calculateServiceAreaReadiness("411001", 11, 3).isReady).toBe(true);
  });

  it("reports the remaining cook and non-veg requirements", () => {
    expect(calculateServiceAreaReadiness("411001", 7, 1)).toMatchObject({
      cooksNeeded: 4,
      nonVegCooksNeeded: 2,
      isReady: false,
    });
  });
});
