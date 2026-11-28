import { z } from "zod";

export const BOOKING_FIELD_LIMITS = { name: 120, email: 254, note: 2000 } as const;

export const bookingDetailsSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name.").max(BOOKING_FIELD_LIMITS.name),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(BOOKING_FIELD_LIMITS.email)
    .pipe(z.email("Enter a valid email address.")),
  note: z.string().trim().max(BOOKING_FIELD_LIMITS.note).optional(),
});

export const bookingRequestSchema = bookingDetailsSchema.extend({
  attemptId: z.uuidv4(),
  startsAt: z.iso.datetime(),
});

export type BookingDetailsValues = Required<z.infer<typeof bookingDetailsSchema>>;
export type BookingRequest = z.infer<typeof bookingRequestSchema>;

export type AvailableBookingSlots = {
  status: "available";
  days: { date: string; starts: string[] }[];
  timeZone: string;
  durationMinutes: number;
};
