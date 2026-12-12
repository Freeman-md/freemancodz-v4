import "server-only";

import { GOOGLE_CALENDAR_URL, REQUEST_TIMEOUT_MS } from "./constants";
import { createCalendarOAuth } from "./helpers/oauth";
import { parseBusyPeriods, parseEvent, parseEventLookup } from "./schema";
import type { CalendarEvent, GoogleCalendarConfig } from "./types";

export class GoogleCalendarClient {
  private readonly oauth: ReturnType<typeof createCalendarOAuth>;

  constructor(
    private readonly getConfig: () => GoogleCalendarConfig,
    private readonly request: typeof fetch = fetch,
  ) {
    this.oauth = createCalendarOAuth(getConfig, request);
  }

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

    return parseBusyPeriods(await response.json(), calendarId);
  }

  async getEvent(id: string): Promise<CalendarEvent | null> {
    const lookup = await this.inspectEvent(id);

    return lookup.status === "found" ? lookup.event : null;
  }

  async inspectEvent(id: string) {
    const response = await this.call(this.eventPath(id), {}, [404, 410]);

    if (response.status === 404) {
      return { status: "missing" } as const;
    }

    if (response.status === 410) {
      return { status: "cancelled" } as const;
    }

    const event = parseEventLookup(await response.json());

    return event ? ({ status: "found", event } as const) : ({ status: "cancelled" } as const);
  }

  async createEvent(input: {
    id: string;
    title: string;
    start: Date;
    end: Date;
    timeZone: string;
    bookingKey?: string;
    privateDescription?: string;
  }) {
    const response = await this.call(
      `${this.eventPath()}?conferenceDataVersion=1&sendUpdates=none`,
      {
        method: "POST",
        body: JSON.stringify({
          id: input.id,
          summary: input.title,
          ...(input.privateDescription && {
            description: input.privateDescription
              .replaceAll("&", "&amp;")
              .replaceAll("<", "&lt;")
              .replaceAll(">", "&gt;"),
            visibility: "private",
            guestsCanInviteOthers: false,
            guestsCanSeeOtherGuests: false,
          }),
          transparency: "opaque",
          start: { dateTime: input.start.toISOString(), timeZone: input.timeZone },
          end: { dateTime: input.end.toISOString(), timeZone: input.timeZone },
          extendedProperties: { private: { bookingKey: input.bookingKey ?? input.id } },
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

  async inviteGuest(event: CalendarEvent, email: string, notifyGuest = true) {
    const response = await this.call(
      `${this.eventPath(event.id)}?conferenceDataVersion=1&sendUpdates=${notifyGuest ? "all" : "none"}`,
      {
        method: "PATCH",
        headers: { "If-Match": event.etag },
        body: JSON.stringify({ attendees: [{ email }] }),
      },
      [400, 401, 403, 404, 410, 412, 429, 500, 502, 503, 504],
    );

    if (response.ok) {
      return { status: "updated", event: parseEvent(await response.json()) } as const;
    }

    const httpStatus = response.status;

    if (httpStatus === 412) {
      return { status: "version_conflict", httpStatus } as const;
    }

    return {
      status: httpStatus === 429 || httpStatus >= 500 ? "transient_failure" : "rejected",
      httpStatus,
    } as const;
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

    headers.set("Authorization", `Bearer ${await this.oauth.getAccessToken()}`);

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
      this.oauth.invalidateAccessToken();
    }

    if (!response.ok && !allowedStatuses.includes(response.status)) {
      throw new Error("Google Calendar request failed.");
    }

    return response;
  }
}
