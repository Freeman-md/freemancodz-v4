import { bookingRequestSchema, type AvailableBookingSlots } from "./booking.contract";

export const shoppingBookingSchema = bookingRequestSchema.omit({ note: true });

export type ShoppingBookingInput = ReturnType<typeof shoppingBookingSchema.parse>;

export type ShoppingAvailability = AvailableBookingSlots | { status: "denied" | "unavailable" };

export type ShoppingBookingResult =
  | { status: "confirmed" | "invitation_pending"; startsAt: string }
  | { status: "denied" | "invalid_details" | "slot_taken" | "booking_pending" | "unavailable" };
