import type {
  AvailableBookingSlots,
  BookingDetailsValues,
  BookingRequest,
} from "@/contracts/booking.contract";

export type BookingStep = "slots" | "details" | "confirmation";
export type BookingField = keyof BookingDetailsValues;
export type BookingDetailsErrors = Partial<Record<BookingField, string>>;

export type BookingAvailability =
  AvailableBookingSlots | { status: "unavailable" } | { status: "blocked"; message: string };

export type BookingConfirmation = { status: "confirmed" | "invitation_pending"; startsAt: string };

export type BookingResult =
  | { status: "checkout"; url: string }
  | BookingConfirmation
  | { status: "slot_taken" }
  | { status: "booking_pending"; message?: string }
  | { status: "failed" | "blocked"; message: string };

export type BookingActions = {
  loadSlots: () => Promise<BookingAvailability>;
  submitBooking: (request: BookingRequest, attemptStartedAt: number) => Promise<BookingResult>;
};
