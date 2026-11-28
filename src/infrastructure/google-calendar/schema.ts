import { z } from "zod";

export const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const timestampSchema = z.iso.datetime({ offset: true });

const freeBusySchema = z.object({
  calendars: z.record(
    z.string(),
    z.object({
      errors: z.array(z.unknown()).optional(),
      busy: z.array(z.object({ start: timestampSchema, end: timestampSchema })).optional(),
    }),
  ),
});

const eventSchema = z.object({
  id: z.string().min(1),
  etag: z.string().min(1),
  start: z.object({ dateTime: timestampSchema }),
  extendedProperties: z
    .object({ private: z.object({ bookingKey: z.string().optional() }).optional() })
    .optional(),
  attendees: z
    .array(z.object({ email: z.string().min(1), organizer: z.boolean().optional() }))
    .default([]),
  hangoutLink: z.url().optional(),
  conferenceData: z
    .object({
      entryPoints: z.array(z.object({ entryPointType: z.string(), uri: z.url() })).optional(),
    })
    .optional(),
});

const cancelledEventSchema = z.object({ status: z.literal("cancelled") });

export function parseEvent(body: unknown) {
  const event = eventSchema.parse(body);

  return {
    id: event.id,
    etag: event.etag,
    startsAt: new Date(event.start.dateTime).toISOString(),
    bookingKey: event.extendedProperties?.private?.bookingKey,
    guests: event.attendees.filter(({ organizer }) => !organizer).map(({ email }) => email),
    meetReady: Boolean(
      event.hangoutLink ||
      event.conferenceData?.entryPoints?.some(({ entryPointType }) => entryPointType === "video"),
    ),
  };
}

export function parseEventLookup(body: unknown) {
  return cancelledEventSchema.safeParse(body).success ? null : parseEvent(body);
}

export function parseBusyPeriods(body: unknown, calendarId: string) {
  const { calendars } = freeBusySchema.parse(body);

  const calendarsReturned = Object.values(calendars);

  const result =
    calendars[calendarId] ??
    (calendarId === "primary" && calendarsReturned.length === 1 ? calendarsReturned[0] : undefined);

  if (!result?.busy || result.errors?.length) {
    throw new Error("Calendar availability is unavailable.");
  }

  return result.busy.map((period) => {
    const busy = { start: new Date(period.start), end: new Date(period.end) };

    if (busy.end <= busy.start) {
      throw new Error("Calendar returned an invalid busy period.");
    }

    return busy;
  });
}
