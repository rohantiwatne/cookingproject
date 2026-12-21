import { describe, expect, it } from "vitest";
import {
  bookingPartySizeOptions,
  customerBookingMenuSelectionSchema,
  customerBookingRequestSchema,
  getBookingDurationMinutes,
  getBookingEndTime,
  getTodayInIndia,
  getFirstRecurringVisitDate,
} from "@/lib/validation/customer-booking";

const commonFields = {
  addressId: "4af491a1-dcf1-4cba-9fc9-7f38a613a8f4",
  partySize: 4,
  startTime: "09:00",
};

describe("customerBookingRequestSchema", () => {
  it("accepts a one-time booking with a party size", () => {
    expect(
      customerBookingRequestSchema.safeParse({
        ...commonFields,
        scheduleType: "one_time",
        serviceDate: "2030-01-05",
        subscriptionStartDate: null,
        weekdays: [],
      }).success,
    ).toBe(true);
  });

  it("accepts recurring bookings and rejects duplicate or missing weekdays", () => {
    const request = {
      ...commonFields,
      scheduleType: "recurring",
      serviceDate: null,
      subscriptionStartDate: "2030-01-01",
      weekdays: [1, 3, 5],
    };
    expect(customerBookingRequestSchema.safeParse(request).success).toBe(true);
    expect(
      customerBookingRequestSchema.safeParse({
        ...request,
        weekdays: [1, 1],
      }).success,
    ).toBe(false);
    expect(
      customerBookingRequestSchema.safeParse({
        ...request,
        weekdays: [],
      }).success,
    ).toBe(false);
  });

  it("rejects invalid dates, party sizes, and visits that pass midnight", () => {
    const request = {
      ...commonFields,
      scheduleType: "one_time",
      serviceDate: "2030-01-05",
      subscriptionStartDate: null,
      weekdays: [],
    };
    expect(
      customerBookingRequestSchema.safeParse({
        ...request,
        serviceDate: "2030-02-30",
      }).success,
    ).toBe(false);
    expect(
      customerBookingRequestSchema.safeParse({
        ...request,
        partySize: 9,
      }).success,
    ).toBe(false);
    expect(
      customerBookingRequestSchema.safeParse({
        ...request,
        startTime: "23:00",
      }).success,
    ).toBe(false);
  });
});

describe("booking duration", () => {
  it("returns today's India date for same-day booking inputs", () => {
    expect(getTodayInIndia(new Date("2030-01-05T20:00:00.000Z"))).toBe(
      "2030-01-06",
    );
  });

  it("finds the first selected weekday on or after the series start", () => {
    expect(getFirstRecurringVisitDate("2030-01-01", [1, 3, 5])).toBe(
      "2030-01-02",
    );
    expect(getFirstRecurringVisitDate("2030-01-01", [])).toBeNull();
  });

  it("maps each supported party size to its agreed duration", () => {
    expect(
      bookingPartySizeOptions.map(({ durationMinutes }) => durationMinutes),
    ).toEqual([60, 60, 90, 90, 120, 120, 150, 150]);
    expect(getBookingDurationMinutes(0)).toBeNull();
    expect(getBookingDurationMinutes(9)).toBeNull();
  });

  it("calculates end time and rejects durations that cross midnight", () => {
    expect(getBookingEndTime("09:00", 4)).toBe("10:30");
    expect(getBookingEndTime("23:00", 4)).toBeNull();
  });
});

describe("customerBookingMenuSelectionSchema", () => {
  it("accepts unique dish and extra IDs", () => {
    expect(
      customerBookingMenuSelectionSchema.safeParse({
        dishIds: ["4af491a1-dcf1-4cba-9fc9-7f38a613a8f4"],
        extraIds: ["3e3ed75a-cacc-4716-8185-2ab184632d18"],
      }).success,
    ).toBe(true);
  });

  it("rejects malformed or repeated item IDs", () => {
    expect(
      customerBookingMenuSelectionSchema.safeParse({
        dishIds: [],
        extraIds: [],
      }).success,
    ).toBe(false);
    expect(
      customerBookingMenuSelectionSchema.safeParse({
        dishIds: ["not-a-uuid"],
        extraIds: [],
      }).success,
    ).toBe(false);
    expect(
      customerBookingMenuSelectionSchema.safeParse({
        dishIds: [
          "4af491a1-dcf1-4cba-9fc9-7f38a613a8f4",
          "4af491a1-dcf1-4cba-9fc9-7f38a613a8f4",
        ],
        extraIds: [],
      }).success,
    ).toBe(false);
  });
});
