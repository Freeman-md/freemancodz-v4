"use server";

import { headers } from "next/headers";
import {
  shoppingBookingSchema,
  type ShoppingAvailability,
  type ShoppingBookingResult,
} from "@/contracts/shopping-assistant-booking.contract";
import {
  getShoppingAssistantPrice,
  isShoppingBookingReady,
  isVercelRuntime,
} from "@/infrastructure/config/env";
import { logger } from "@/infrastructure/logging/logger";
import { shoppingAssistantBooking } from "@/modules/composition";
import { publicBookingIdentity } from "./_lib/request-identity";

export async function loadBookingSlots(): Promise<ShoppingAvailability> {
  const identity = publicBookingIdentity(await headers(), isVercelRuntime());

  const amount = getShoppingAssistantPrice();

  if (!identity || amount === null || !isShoppingBookingReady(amount)) {
    return { status: "unavailable" };
  }

  try {
    return await shoppingAssistantBooking.getSlots(identity.ip, amount > 0);
  } catch {
    logger.error("shopping_assistant.slots_unavailable");

    return { status: "unavailable" };
  }
}

export async function submitBooking(
  input: unknown,
  attemptStartedAt: unknown,
): Promise<ShoppingBookingResult> {
  const booking = shoppingBookingSchema.safeParse(input);

  if (
    !booking.success ||
    typeof attemptStartedAt !== "number" ||
    !Number.isSafeInteger(attemptStartedAt)
  ) {
    return { status: "invalid_details" };
  }

  const identity = publicBookingIdentity(await headers(), isVercelRuntime());

  const amount = getShoppingAssistantPrice();

  if (!identity || amount === null || !isShoppingBookingReady(amount)) {
    return { status: "unavailable" };
  }

  try {
    return await shoppingAssistantBooking.book(
      booking.data,
      identity.ip,
      amount,
      identity.origin + "/services/shopping-assistant",
      attemptStartedAt,
    );
  } catch {
    logger.error("shopping_assistant.booking_unavailable");

    return { status: "booking_pending" };
  }
}
