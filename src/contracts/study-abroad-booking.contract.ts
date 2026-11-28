import { z } from "zod";
import { bookingRequestSchema, type AvailableBookingSlots } from "./booking.contract";

export const inviteSchema = z.uuidv4();

export const bookCallSchema = bookingRequestSchema.extend({
  uuid: inviteSchema,
});

export type BookCallInput = z.infer<typeof bookCallSchema>;

export type BookingAvailability =
  AvailableBookingSlots | { status: "invalid_invite" } | { status: "unavailable" };

export type BookCallResult =
  | { status: "confirmed" | "invitation_pending"; startsAt: string }
  | {
      status:
        "invalid_invite" | "invalid_details" | "slot_taken" | "booking_pending" | "booking_failed";
    };
