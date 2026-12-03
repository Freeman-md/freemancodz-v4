export const OUTREACH_BASE_ID = "appQz7S65KE7SkkM7";
export const PROSPECTS_TABLE_ID = "tbl9pOUEmRvpyY83l";
export const PROSPECT_CALLS_TABLE_ID = "tblvRRJ6dw8S1HTB7";

export const WALKTHROUGH_PREFIX = "study-abroad/current";

export const BOOKING_EVENT_TITLE = "Study Abroad walkthrough call";

export const MEET_RECHECK_DELAYS_MS = [0, 500, 1_500, 3_000] as const;

export const BOOKING_SCHEDULE = {
  timeZone: "Europe/London",
  days: 7,
  weekdays: [1, 2, 3, 4, 5],
  startHour: 12,
  endHour: 14,
  durationMinutes: 30,
} as const;
