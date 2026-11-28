import "server-only";

import { z } from "zod";

type GoogleCalendarConfig = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  calendarId: string;
};

const GOOGLE_CALENDAR_URL = "https://www.googleapis.com/calendar/v3";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

const REQUEST_TIMEOUT_MS = 5_000;

const tokenSchema = z.object({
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

function parseEvent(body: unknown) {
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

export type CalendarEvent = ReturnType<typeof parseEvent>;

export class GoogleCalendarClient {
  private accessToken?: { value: string; expiresAt: number };

  constructor(
    private readonly getConfig: () => GoogleCalendarConfig,
    private readonly request: typeof fetch = fetch,
  ) {}

  async getBusyPeriods(start: Date, end: Date) {
    const { calendarId } = this.getConfig();

    const response = await this.call("/freeBusy", {
      method: "POST",
      body: JSON.stringify({
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        items: [{ id: calendarId }],
      }),
    });

    const { calendars } = freeBusySchema.parse(await response.json());

    const calendarsReturned = Object.values(calendars);

    const result =
      calendars[calendarId] ??
      (calendarId === "primary" && calendarsReturned.length === 1
        ? calendarsReturned[0]
        : undefined);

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

  async getEvent(id: string): Promise<CalendarEvent | null> {
    const response = await this.call(this.eventPath(id), {}, [404, 410]);

    if (response.status === 404 || response.status === 410) {
      return null;
    }

    const body: unknown = await response.json();

    if (z.object({ status: z.literal("cancelled") }).safeParse(body).success) {
      return null;
    }

    return parseEvent(body);
  }

  async createEvent(input: { id: string; start: Date; end: Date; timeZone: string }) {
    const response = await this.call(
      `${this.eventPath()}?conferenceDataVersion=1&sendUpdates=none`,
      {
        method: "POST",
        body: JSON.stringify({
          id: input.id,
          summary: "Study Abroad walkthrough call",
          transparency: "opaque",
          start: { dateTime: input.start.toISOString(), timeZone: input.timeZone },
          end: { dateTime: input.end.toISOString(), timeZone: input.timeZone },
          extendedProperties: { private: { bookingKey: input.id } },
          conferenceData: {
            createRequest: {
              requestId: input.id,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          },
        }),
      },
    );

    return parseEvent(await response.json());
  }

  async inviteGuest(event: CalendarEvent, email: string) {
    const response = await this.call(
      `${this.eventPath(event.id)}?conferenceDataVersion=1&sendUpdates=all`,
      {
        method: "PATCH",
        headers: { "If-Match": event.etag },
        body: JSON.stringify({ attendees: [{ email }] }),
      },
    );

    return parseEvent(await response.json());
  }

  async deleteEvent(event: CalendarEvent) {
    await this.call(
      `${this.eventPath(event.id)}?sendUpdates=none`,
      { method: "DELETE", headers: { "If-Match": event.etag } },
      [404, 410],
    );
  }

  private eventPath(id?: string) {
    const path = `/calendars/${encodeURIComponent(this.getConfig().calendarId)}/events`;

    return id ? `${path}/${encodeURIComponent(id)}` : path;
  }

  private async call(path: string, options: RequestInit, allowedStatuses: number[] = []) {
    const headers = new Headers(options.headers);

    headers.set("Authorization", `Bearer ${await this.getAccessToken()}`);

    if (options.body) {
      headers.set("Content-Type", "application/json");
    }

    const response = await this.request(`${GOOGLE_CALENDAR_URL}${path}`, {
      ...options,
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 401) {
      this.accessToken = undefined;
    }

    if (!response.ok && !allowedStatuses.includes(response.status)) {
      throw new Error("Google Calendar request failed.");
    }

    return response;
  }

  private async getAccessToken() {
    if (this.accessToken && this.accessToken.expiresAt > Date.now()) {
      return this.accessToken.value;
    }

    const { clientId, clientSecret, refreshToken } = this.getConfig();

    const response = await this.request(GOOGLE_TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error("Google Calendar authorization failed.");
    }

    const token = tokenSchema.parse(await response.json());

    this.accessToken = {
      value: token.access_token,
      expiresAt: Date.now() + token.expires_in * 1_000 - 30_000,
    };

    return token.access_token;
  }
}
