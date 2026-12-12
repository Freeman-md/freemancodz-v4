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
  end: z.object({ dateTime: timestampSchema }).optional(),
  iCalUID: z.string().min(1).optional(),
  organizer: z.object({ email: z.email().optional() }).optional(),
  sequence: z.number().int().nonnegative().default(0),
  created: timestampSchema.optional(),
  updated: timestampSchema.optional(),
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

  const meetUrl = [
    event.hangoutLink,
    ...(event.conferenceData?.entryPoints
      ?.filter(({ entryPointType }) => entryPointType === "video")
      .map(({ uri }) => uri) ?? []),
  ].find((value) => {
    const url = value && URL.parse(value);

    return url && url.origin === "https://meet.google.com";
  });

  const timestamp = event.updated ?? event.created;

  const invitation =
    meetUrl && event.iCalUID && event.organizer?.email && event.end && timestamp
      ? {
          meetUrl,
          uid: event.iCalUID,
          organizer: event.organizer.email,
          endsAt: new Date(event.end.dateTime).toISOString(),
          sequence: event.sequence,
          timestamp,
        }
      : null;

  return {
    id: event.id,
    etag: event.etag,
    startsAt: new Date(event.start.dateTime).toISOString(),
    bookingKey: event.extendedProperties?.private?.bookingKey,
    guests: event.attendees.filter(({ organizer }) => !organizer).map(({ email }) => email),
    ...(invitation && { invitation }),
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
