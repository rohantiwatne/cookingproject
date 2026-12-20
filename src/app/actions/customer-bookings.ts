"use server";

import { revalidatePath } from "next/cache";
import {
  cancelCustomerBooking as cancelCustomerBookingRecord,
  createCustomerBooking as createCustomerBookingRecord,
  getCustomerBookingForManagement,
  listAvailableCooks,
  listAvailableCooksForReschedule,
  listApprovedCooksForPostalCode,
  rescheduleCustomerBooking as rescheduleCustomerBookingRecord,
  type AvailableCook,
  type CustomerBookingForManagement,
} from "@/lib/database/customer-bookings";
import { getCustomerAddressPostalCode } from "@/lib/database/customer-addresses";
import { getServiceAreaReadiness } from "@/lib/service-area-readiness";
import {
  getCustomerBookingPartySizeForAvailability,
  isCustomerBookingChangeAllowed,
} from "@/lib/customer-booking-management";
import { requireCustomerSession } from "@/lib/supabase/customer-session";
import {
  customerBookingMenuSelectionSchema,
  customerBookingRequestSchema,
  customerBookingScheduleChangeSchema,
} from "@/lib/validation/customer-booking";
import { z } from "zod";

const assignmentSchema = z.object({
  mode: z.enum(["choose", "auto"]),
  cookId: z.uuid().nullable(),
});

const rescheduleAssignmentSchema = z.object({
  mode: z.enum(["keep", "choose", "auto"]),
  cookId: z.uuid().nullable(),
});

export type AvailableCookOption = Pick<
  AvailableCook,
  "id" | "display_name" | "supported_cuisines"
>;

export async function searchAvailableCooks(
  input: unknown,
  requiresNonVeg = false,
): Promise<{
  cooks?: AvailableCookOption[];
  error?: string;
}> {
  const { supabase } = await requireCustomerSession();
  const parsed = customerBookingRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Check your address and timing details." };
  }

  const { data, error } = await listAvailableCooks(supabase, parsed.data);
  if (error) {
    if (error.message.includes("not enabled for bookings")) {
      return {
        error:
          "Bookings are not open in this PIN code yet. The area needs at least 11 active cooks, including 3 non-veg cooks.",
      };
    }
    return { error: "We couldn't check cook availability. Please try again." };
  }

  const eligibleCooks = requiresNonVeg
    ? await supabase
        .from("cook_profiles")
        .select("id")
        .eq("is_active", true)
        .eq("can_cook_non_veg", true)
        .in(
          "id",
          data.map((cook) => cook.id),
        )
    : null;

  if (eligibleCooks?.error) {
    return { error: "We couldn't check cook capabilities. Please try again." };
  }
  const eligibleCookIds = eligibleCooks
    ? new Set(eligibleCooks.data.map((cook) => cook.id))
    : null;

  return {
    cooks: data
      .filter((cook) => !eligibleCookIds || eligibleCookIds.has(cook.id))
      .map(({ id, display_name, supported_cuisines }) => ({
        id,
        display_name,
        supported_cuisines,
      })),
  };
}

export async function searchApprovedCooksForAddress(
  addressId: unknown,
): Promise<{ cooks?: AvailableCookOption[]; error?: string }> {
  const { supabase, userId } = await requireCustomerSession();
  const parsedAddressId = z.uuid().safeParse(addressId);

  if (!parsedAddressId.success) {
    return { error: "Choose one of your saved addresses to see cooks." };
  }

  const { data: address, error: addressError } =
    await getCustomerAddressPostalCode(supabase, userId, parsedAddressId.data);

  if (addressError) {
    return { error: "We couldn't load this address. Please try again." };
  }

  if (!address) {
    return { error: "Choose one of your saved addresses to see cooks." };
  }

  const readinessResult = await getServiceAreaReadiness(
    supabase,
    address.postal_code,
  );
  if (readinessResult.error) {
    return {
      error: "We couldn't check service availability. Please try again.",
    };
  }
  if (!readinessResult.data?.isReady) {
    const readiness = readinessResult.data;
    return {
      error: `Bookings are not open in PIN ${address.postal_code} yet. It needs ${readiness?.cooksNeeded ?? 11} more approved cooks and ${readiness?.nonVegCooksNeeded ?? 3} more non-veg cooks.`,
    };
  }

  const { data, error } = await listApprovedCooksForPostalCode(
    supabase,
    address.postal_code,
  );

  if (error) {
    return {
      error:
        "We couldn't load approved cooks for this location. Please try again.",
    };
  }

  return {
    cooks: data.map(({ id, display_name, supported_cuisines }) => ({
      id,
      display_name,
      supported_cuisines,
    })),
  };
}

async function loadEditableBooking(
  supabase: Awaited<ReturnType<typeof requireCustomerSession>>["supabase"],
  userId: string,
  bookingId: string,
): Promise<{ booking: CustomerBookingForManagement } | { error: string }> {
  const { data: booking, error } = await getCustomerBookingForManagement(
    supabase,
    userId,
    bookingId,
  );

  if (error) {
    return { error: "We couldn't load this booking. Please try again." };
  }
  if (!booking || booking.status !== "confirmed") {
    return { error: "This booking is no longer available to change." };
  }
  if (!isCustomerBookingChangeAllowed(booking, new Date())) {
    return {
      error: "Changes must be made at least 2 hours before the next visit.",
    };
  }

  return { booking };
}

function getRescheduleRequest(
  booking: CustomerBookingForManagement,
  schedule: z.infer<typeof customerBookingScheduleChangeSchema>,
) {
  if (schedule.scheduleType !== booking.schedule_type) {
    return { error: "Keep the existing booking type when rescheduling." };
  }

  const partySize = getCustomerBookingPartySizeForAvailability(booking);
  if (partySize === null) {
    return {
      error:
        "We couldn't determine this booking's cooking duration. Please contact support.",
    };
  }

  const parsed = customerBookingRequestSchema.safeParse({
    addressId: booking.address_id,
    partySize,
    ...schedule,
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Check the new date, days, and time.",
    };
  }

  return { request: parsed.data };
}

function getBookingChangeError(error: { message: string }) {
  if (error.message.includes("2 hours")) {
    return "Changes must be made at least 2 hours before the next visit.";
  }
  if (error.message.includes("No cook is available")) {
    return "No cook is available for that new time. Choose another date or time.";
  }
  if (
    error.message.includes("selected cook") ||
    error.message.includes("current cook")
  ) {
    return "That cook is no longer available for the new time. Check availability again.";
  }
  if (
    error.message.includes("not found") ||
    error.message.includes("confirmed")
  ) {
    return "This booking is no longer available to change. Refresh your bookings.";
  }

  return "We couldn't update this booking. Please review the details and try again.";
}

export async function cancelCustomerBooking(
  bookingId: unknown,
): Promise<{ bookingId?: string; error?: string }> {
  const { supabase, userId } = await requireCustomerSession();
  const parsedBookingId = z.uuid().safeParse(bookingId);
  if (!parsedBookingId.success) {
    return { error: "This booking is no longer available to cancel." };
  }

  const editable = await loadEditableBooking(
    supabase,
    userId,
    parsedBookingId.data,
  );
  if ("error" in editable) return editable;

  const { data, error } = await cancelCustomerBookingRecord(
    supabase,
    editable.booking.id,
  );
  if (error) return { error: getBookingChangeError(error) };
  if (!data) {
    throw new Error("The cancelled booking response is missing its ID.");
  }

  revalidatePath("/customer/bookings");
  return { bookingId: data };
}

export async function searchCooksForReschedule(
  bookingId: unknown,
  schedule: unknown,
): Promise<{
  cooks?: AvailableCookOption[];
  currentCookId?: string;
  error?: string;
}> {
  const { supabase, userId } = await requireCustomerSession();
  const parsedBookingId = z.uuid().safeParse(bookingId);
  const parsedSchedule =
    customerBookingScheduleChangeSchema.safeParse(schedule);

  if (!parsedBookingId.success || !parsedSchedule.success) {
    return { error: "Check the new date, days, and time." };
  }

  const editable = await loadEditableBooking(
    supabase,
    userId,
    parsedBookingId.data,
  );
  if ("error" in editable) return editable;

  const request = getRescheduleRequest(editable.booking, parsedSchedule.data);
  if ("error" in request) return request;

  const { data, error } = await listAvailableCooksForReschedule(
    supabase,
    editable.booking.id,
    request.request,
  );
  if (error) {
    return { error: getBookingChangeError(error) };
  }

  return {
    cooks: await filterCooksForMenu(
      supabase,
      data,
      editable.booking.selected_items,
    ).then((cooks) =>
      cooks.map(({ id, display_name, supported_cuisines }) => ({
        id,
        display_name,
        supported_cuisines,
      })),
    ),
    currentCookId: editable.booking.cook_id,
  };
}

function bookingNeedsNonVeg(selectedItems: unknown) {
  return (
    Array.isArray(selectedItems) &&
    selectedItems.some(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        "dietaryType" in item &&
        item.dietaryType === "non_vegetarian",
    )
  );
}

async function filterCooksForMenu(
  supabase: Awaited<ReturnType<typeof requireCustomerSession>>["supabase"],
  cooks: AvailableCook[],
  selectedItems: unknown,
) {
  if (!bookingNeedsNonVeg(selectedItems)) return cooks;

  const capabilityResult = await supabase
    .from("cook_profiles")
    .select("id")
    .eq("can_cook_non_veg", true)
    .in(
      "id",
      cooks.map((cook) => cook.id),
    );
  if (capabilityResult.error) {
    throw new Error("Unable to check non-vegetarian cook capability.", {
      cause: capabilityResult.error,
    });
  }

  const capableIds = new Set(capabilityResult.data.map((cook) => cook.id));
  return cooks.filter((cook) => capableIds.has(cook.id));
}

export async function rescheduleCustomerBooking(
  bookingId: unknown,
  schedule: unknown,
  assignment: unknown,
): Promise<{ bookingId?: string; error?: string }> {
  const { supabase, userId } = await requireCustomerSession();
  const parsedBookingId = z.uuid().safeParse(bookingId);
  const parsedSchedule =
    customerBookingScheduleChangeSchema.safeParse(schedule);
  const parsedAssignment = rescheduleAssignmentSchema.safeParse(assignment);

  if (
    !parsedBookingId.success ||
    !parsedSchedule.success ||
    !parsedAssignment.success
  ) {
    return { error: "Check the new schedule and cook assignment." };
  }

  const { mode, cookId } = parsedAssignment.data;
  if (
    (mode === "choose" && cookId === null) ||
    (mode !== "choose" && cookId !== null)
  ) {
    return {
      error: "Choose an available cook or select automatic assignment.",
    };
  }

  const editable = await loadEditableBooking(
    supabase,
    userId,
    parsedBookingId.data,
  );
  if ("error" in editable) return editable;

  const request = getRescheduleRequest(editable.booking, parsedSchedule.data);
  if ("error" in request) return request;

  const { data, error } = await rescheduleCustomerBookingRecord(
    supabase,
    editable.booking.id,
    request.request,
    mode,
    cookId,
  );
  if (error) return { error: getBookingChangeError(error) };
  if (!data) {
    throw new Error("The rescheduled booking response is missing its ID.");
  }

  revalidatePath("/customer/bookings");
  return { bookingId: data };
}

export async function createCustomerBooking(
  input: unknown,
  assignment: unknown,
  menuSelection: unknown,
): Promise<{ bookingId?: string; error?: string }> {
  const { supabase } = await requireCustomerSession();
  const parsedRequest = customerBookingRequestSchema.safeParse(input);
  const parsedAssignment = assignmentSchema.safeParse(assignment);
  const parsedMenuSelection =
    customerBookingMenuSelectionSchema.safeParse(menuSelection);

  if (
    !parsedRequest.success ||
    !parsedAssignment.success ||
    !parsedMenuSelection.success
  ) {
    return {
      error:
        parsedMenuSelection.error?.issues[0]?.message ??
        "Check your booking details, menu selections, and assignment choice.",
    };
  }

  if (
    (parsedAssignment.data.mode === "choose" &&
      parsedAssignment.data.cookId === null) ||
    (parsedAssignment.data.mode === "auto" &&
      parsedAssignment.data.cookId !== null)
  ) {
    return { error: "Choose a cook or select automatic assignment." };
  }

  const { data, error } = await createCustomerBookingRecord(
    supabase,
    parsedRequest.data,
    parsedAssignment.data.mode,
    parsedAssignment.data.cookId,
    parsedMenuSelection.data,
  );
  if (error) {
    if (
      error.message.includes("Some selected menu items are no longer available")
    ) {
      return {
        error:
          "One or more selected menu items are no longer available. Return to the menu and choose again.",
      };
    }

    if (error.message.includes("No cook is available")) {
      return {
        error: "No cook is available for that address and timing. Try again.",
      };
    }
    if (error.message.includes("no longer available")) {
      return {
        error:
          "That cook is no longer available for this time. Check availability again.",
      };
    }
    if (error.message.includes("future date")) {
      return { error: "Choose a future date for a one-time booking." };
    }
    return {
      error:
        "We couldn't confirm this booking. Please review the details and try again.",
    };
  }

  if (!data) {
    throw new Error(
      "The booking was created without returning its identifier.",
    );
  }

  revalidatePath("/customer/bookings");
  return { bookingId: data };
}
