import { describe, expect, it } from "vitest";
import { calculateCookEarnings } from "@/lib/cook-earnings";
import type { CustomerBooking } from "@/lib/database/customer-bookings";

function booking(values: Partial<CustomerBooking>): CustomerBooking {
  return {
    id: "booking-1",
    customer_id: "customer-1",
    address_id: "address-1",
    cook_id: "cook-1",
    cook_name: "Test Cook",
    cuisine: null,
    party_size: 2,
    schedule_type: "one_time",
    service_date: "2030-01-05",
    subscription_start_date: null,
    weekdays: null,
    start_time: "09:00:00",
    end_time: "10:00:00",
    assignment_mode: "choose",
    selected_items: [],
    status: "confirmed",
    created_at: "2030-01-01T00:00:00.000Z",
    ...values,
  };
}

describe("calculateCookEarnings", () => {
  it("pays the configured percentage after a one-time visit ends", () => {
    const result = calculateCookEarnings(
      [booking({})],
      65,
      new Date("2030-01-05T05:00:00.000Z"),
    );

    expect(result.completedVisits).toBe(1);
    expect(result.earnedAmount).toBe(77);
    expect(result.pendingAmount).toBe(0);
  });

  it("splits weekly plan value across selected weekdays", () => {
    const result = calculateCookEarnings(
      [
        booking({
          schedule_type: "recurring",
          service_date: null,
          subscription_start_date: "2030-01-01",
          weekdays: [2, 3],
        }),
      ],
      65,
      new Date("2030-01-03T05:00:00.000Z"),
    );

    expect(result.completedVisits).toBe(2);
    expect(result.earnedAmount).toBe(1092);
    expect(result.pendingAmount).toBe(546);
  });
});
