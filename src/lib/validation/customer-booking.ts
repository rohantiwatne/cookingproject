import { z } from "zod";

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const weekdaySchema = z.number().int().min(1).max(7);
export const bookingPartySizeOptions = [
  { partySize: 1, durationMinutes: 60 },
  { partySize: 2, durationMinutes: 60 },
  { partySize: 3, durationMinutes: 90 },
  { partySize: 4, durationMinutes: 90 },
  { partySize: 5, durationMinutes: 120 },
  { partySize: 6, durationMinutes: 120 },
  { partySize: 7, durationMinutes: 150 },
  { partySize: 8, durationMinutes: 150 },
] as const;

export function getTodayInIndia(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function getTomorrowInIndia(now = new Date()) {
  const today = getTodayInIndia(now);
  const [year, month, day] = today.split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));

  return toDateInputValue(tomorrow);
}

function toDateInputValue(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

export function getFirstRecurringVisitDate(
  startDate: string,
  weekdays: number[],
) {
  if (!startDate) return null;
  const [year, month, day] = startDate.split("-").map(Number);
  const start = Date.UTC(year, month - 1, day);

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(start + offset * 86_400_000);
    if (weekdays.includes(candidate.getUTCDay() || 7)) {
      return toDateInputValue(candidate);
    }
  }

  return null;
}

export function getBookingDurationMinutes(partySize: number) {
  return (
    bookingPartySizeOptions.find((option) => option.partySize === partySize)
      ?.durationMinutes ?? null
  );
}

export function getBookingEndTime(startTime: string, partySize: number) {
  const parsedStartTime = timeSchema.safeParse(startTime);
  const durationMinutes = getBookingDurationMinutes(partySize);
  if (!parsedStartTime.success || durationMinutes === null) return null;

  const [hours, minutes] = parsedStartTime.data.split(":").map(Number);
  const totalMinutes = hours * 60 + minutes + durationMinutes;
  if (totalMinutes >= 24 * 60) return null;

  const endHours = Math.floor(totalMinutes / 60);
  const endMinutes = totalMinutes % 60;
  return `${String(endHours).padStart(2, "0")}:${String(endMinutes).padStart(2, "0")}`;
}

const scheduleFields = {
  addressId: z.uuid(),
  partySize: z.number().int().min(1).max(8),
  startTime: timeSchema,
};

export const customerBookingRequestSchema = z
  .discriminatedUnion("scheduleType", [
    z.object({
      ...scheduleFields,
      scheduleType: z.literal("one_time"),
      serviceDate: z.iso.date(),
      subscriptionStartDate: z.null(),
      weekdays: z.array(weekdaySchema).length(0),
    }),
    z.object({
      ...scheduleFields,
      scheduleType: z.literal("recurring"),
      serviceDate: z.null(),
      subscriptionStartDate: z.iso.date(),
      weekdays: z.array(weekdaySchema).min(1).max(7),
    }),
  ])
  .refine(
    (value) => getBookingEndTime(value.startTime, value.partySize) !== null,
    {
      message:
        "Choose a start time that leaves enough time for this group before midnight.",
      path: ["startTime"],
    },
  )
  .refine((value) => new Set(value.weekdays).size === value.weekdays.length, {
    message: "Choose each recurring day only once.",
    path: ["weekdays"],
  });

export const customerBookingScheduleChangeSchema = z
  .discriminatedUnion("scheduleType", [
    z.object({
      scheduleType: z.literal("one_time"),
      serviceDate: z.iso.date(),
      subscriptionStartDate: z.null(),
      weekdays: z.array(weekdaySchema).length(0),
      startTime: timeSchema,
    }),
    z.object({
      scheduleType: z.literal("recurring"),
      serviceDate: z.null(),
      subscriptionStartDate: z.iso.date(),
      weekdays: z.array(weekdaySchema).min(1).max(7),
      startTime: timeSchema,
    }),
  ])
  .refine((value) => new Set(value.weekdays).size === value.weekdays.length, {
    message: "Choose each recurring day only once.",
    path: ["weekdays"],
  });

const uniqueUuidArraySchema = z
  .array(z.uuid())
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Choose each menu item only once.",
  });

export const customerBookingMenuSelectionSchema = z
  .object({
    dishIds: uniqueUuidArraySchema,
    extraIds: uniqueUuidArraySchema,
  })
  .refine(({ dishIds, extraIds }) => dishIds.length + extraIds.length > 0, {
    message: "Choose at least one dish or extra before creating a booking.",
    path: ["dishIds"],
  });

const bookingMenuItemSnapshotSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("dish"),
    id: z.uuid(),
    name: z.string().min(1),
    dietaryType: z.enum(["vegetarian", "egg", "non_vegetarian"]),
  }),
  z.object({
    kind: z.literal("extra"),
    id: z.uuid(),
    name: z.string().min(1),
  }),
]);

export const bookingMenuItemsSnapshotSchema = z.array(
  bookingMenuItemSnapshotSchema,
);

export type CustomerBookingMenuSelection = z.infer<
  typeof customerBookingMenuSelectionSchema
>;
export type BookingMenuItemSnapshot = z.infer<
  typeof bookingMenuItemSnapshotSchema
>;

export type CustomerBookingRequest = z.infer<
  typeof customerBookingRequestSchema
>;
export type CustomerBookingScheduleChange = z.infer<
  typeof customerBookingScheduleChangeSchema
>;
