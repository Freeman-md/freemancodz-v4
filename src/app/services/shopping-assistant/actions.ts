"use server";

import { headers } from "next/headers";
import {
  shoppingBookingSchema,
  type ShoppingAvailability,
  type ShoppingBookingResult,
} from "@/contracts/shopping-assistant-booking.contract";
import { isVercelRuntime } from "@/infrastructure/config/env";
import { logger } from "@/infrastructure/logging/logger";
import { shoppingAssistantBooking } from "@/modules/composition";
import { publicBookingIdentity } from "./_lib/request-identity";

export async function loadBookingSlots(): Promise<ShoppingAvailability> {
  const ip = publicBookingIdentity(await headers(), isVercelRuntime());

  if (!ip) {
    return { status: "unavailable" };
  }

  try {
    return await shoppingAssistantBooking.getSlots(ip);
  } catch {
    logger.error("shopping_assistant.slots_unavailable");

    return { status: "unavailable" };
  }
}

export async function submitBooking(input: unknown): Promise<ShoppingBookingResult> {
  const booking = shoppingBookingSchema.safeParse(input);

  if (!booking.success) {
    return { status: "invalid_details" };
  }

  const ip = publicBookingIdentity(await headers(), isVercelRuntime());

  if (!ip) {
    return { status: "unavailable" };
  }

  try {
    return await shoppingAssistantBooking.book(booking.data, ip);
  } catch {
    logger.error("shopping_assistant.booking_unavailable");

    return { status: "booking_pending" };
  }
}
