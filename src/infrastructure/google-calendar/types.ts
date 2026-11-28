import type { parseEvent } from "./schema";

export type GoogleCalendarConfig = {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  calendarId: string;
};

export type CalendarEvent = ReturnType<typeof parseEvent>;
