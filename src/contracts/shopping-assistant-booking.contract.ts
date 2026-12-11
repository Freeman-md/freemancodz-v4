import { z } from "zod";
import { bookingRequestSchema, type AvailableBookingSlots } from "./booking.contract";

export const shoppingBookingSchema = bookingRequestSchema.omit({ note: true });

export const shoppingCheckoutMetadataSchema = shoppingBookingSchema.extend({
  eventId: z.string().regex(/^[a-f0-9]{64}$/),
  proof: z.string().regex(/^[a-f0-9]{64}$/),
  purpose: z.literal("shopping_walkthrough"),
  delivery: z.literal("resend-v1").optional(),
  amount: z
    .string()
    .regex(/^[1-9]\d{1,5}$/)
    .transform(Number),
});

export type ShoppingBookingInput = ReturnType<typeof shoppingBookingSchema.parse>;

export type ShoppingAvailability = AvailableBookingSlots | { status: "denied" | "unavailable" };

export type ShoppingBookingResult =
  | { status: "checkout"; url: string }
  | { status: "confirmed" | "invitation_pending"; startsAt: string }
  | { status: "denied" | "invalid_details" | "slot_taken" | "booking_pending" | "unavailable" };

export const shoppingCheckoutIdSchema = z
  .string()
  .max(128)
  .regex(/^cs_(?:test|live)_[a-zA-Z0-9_]+$/);

export type ShoppingCheckoutStatus =
  "checking" | "payment_received" | "confirmed" | "refund_pending" | "refunded" | "unavailable";
