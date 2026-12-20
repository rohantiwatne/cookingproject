import type { CookBookingRecord } from "@/lib/database/cook-bookings";

export type CookVisitWindow = {
  startAt: number;
  endAt: number;
};

const INDIA_OFFSET_MINUTES = 5 * 60 + 30;

function getIndiaDate(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

function toIndiaTimestamp(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);

  return (
    Date.UTC(year, month - 1, day, hour, minute, second) -
    INDIA_OFFSET_MINUTES * 60_000
  );
}

function toDateKey(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getDateNumber(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function getNextCookVisit(
  booking: Pick<
    CookBookingRecord,
    | "schedule_type"
    | "service_date"
    | "subscription_start_date"
    | "weekdays"
    | "start_time"
    | "end_time"
  >,
  now: Date,
): CookVisitWindow | null {
  if (booking.schedule_type === "one_time") {
    if (!booking.service_date) return null;

    const visit = {
      startAt: toIndiaTimestamp(booking.service_date, booking.start_time),
      endAt: toIndiaTimestamp(booking.service_date, booking.end_time),
    };

    return visit.endAt > now.getTime() ? visit : null;
  }

  if (booking.schedule_type !== "recurring" || !booking.weekdays?.length) {
    return null;
  }

  const today = getIndiaDate(now);
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const seriesStart =
    booking.subscription_start_date === null
      ? todayUtc
      : getDateNumber(booking.subscription_start_date);
  const searchStart = Math.max(todayUtc, seriesStart);

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(searchStart + offset * 86_400_000);
    const weekday = candidate.getUTCDay() || 7;
    if (!booking.weekdays.includes(weekday)) continue;

    const dateKey = toDateKey(candidate);
    const visit = {
      startAt: toIndiaTimestamp(dateKey, booking.start_time),
      endAt: toIndiaTimestamp(dateKey, booking.end_time),
    };
    if (visit.endAt > now.getTime()) return visit;
  }

  return null;
}
