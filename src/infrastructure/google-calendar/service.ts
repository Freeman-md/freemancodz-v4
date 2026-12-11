import "server-only";

import type { GoogleCalendarClient } from "./client";

export type CalendarSchedule = {
  timeZone: string;
  days: number;
  weekdays: readonly number[];
  startHour: number;
  endHour: number;
  durationMinutes: number;
  stepMinutes?: number;
};

type Period = { start: Date; end: Date };

const DAY_MS = 86_400_000;

const MINUTE_MS = 60_000;

function resolveWallTime(date: string, time: string, formatter: Intl.DateTimeFormat) {
  const wallTime = `${date} ${time}`;

  const wallTimeUtc = Date.parse(`${date}T${time}:00Z`);

  const candidates = new Set<number>();

  // Sample both sides of a clock change so skipped or repeated wall times stay unavailable.
  for (const sample of [wallTimeUtc - DAY_MS, wallTimeUtc, wallTimeUtc + DAY_MS]) {
    const displayed = formatter.format(sample);

    const candidate = wallTimeUtc + sample - Date.parse(`${displayed.replace(" ", "T")}:00Z`);

    if (formatter.format(candidate) === wallTime) {
      candidates.add(candidate);
    }
  }

  const [instant] = candidates;

  return candidates.size === 1 ? new Date(instant) : null;
}

function candidateDays(schedule: CalendarSchedule, now: Date) {
  const dateFormat = new Intl.DateTimeFormat("sv-SE", {
    timeZone: schedule.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const wallTimeFormat = new Intl.DateTimeFormat("sv-SE", {
    timeZone: schedule.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const today = Date.parse(`${dateFormat.format(now)}T00:00:00Z`);

  const duration = schedule.durationMinutes * MINUTE_MS;

  return Array.from({ length: schedule.days }, (_, offset) => {
    const day = new Date(today + offset * DAY_MS);

    const date = day.toISOString().slice(0, 10);

    const slots: Period[] = [];

    if (schedule.weekdays.includes(day.getUTCDay())) {
      for (
        let minute = schedule.startHour * 60;
        minute + schedule.durationMinutes <= schedule.endHour * 60;
        minute += schedule.stepMinutes ?? schedule.durationMinutes
      ) {
        const time = new Date(today + minute * MINUTE_MS).toISOString().slice(11, 16);

        const start = resolveWallTime(date, time, wallTimeFormat);

        if (start && start > now) {
          slots.push({ start, end: new Date(start.getTime() + duration) });
        }
      }
    }

    return { date, slots };
  });
}

function isFree(slot: Period, busy: Period[]) {
  return busy.every((period) => slot.end <= period.start || period.end <= slot.start);
}

export class CalendarAvailabilityService {
  constructor(
    private readonly client: Pick<GoogleCalendarClient, "getBusyPeriods">,
    private readonly now = () => new Date(),
  ) {}

  async getSlots(schedule: CalendarSchedule) {
    const days = candidateDays(schedule, this.now());

    const slots = days.flatMap((day) => day.slots);

    const first = slots.at(0);

    const last = slots.at(-1);

    const busy = first && last ? await this.client.getBusyPeriods(first.start, last.end) : [];

    return days.map(({ date, slots }) => ({
      date,
      starts: slots.filter((slot) => isFree(slot, busy)).map(({ start }) => start.toISOString()),
    }));
  }

  async getAvailableSlot(start: Date, schedule: CalendarSchedule) {
    const slot = candidateDays(schedule, this.now())
      .flatMap((day) => day.slots)
      .find((candidate) => candidate.start.getTime() === start.getTime());

    if (!slot) {
      return null;
    }

    const busy = await this.client.getBusyPeriods(slot.start, slot.end);

    return isFree(slot, busy) ? slot : null;
  }
}
