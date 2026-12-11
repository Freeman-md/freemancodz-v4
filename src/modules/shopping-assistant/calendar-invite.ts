import type { CalendarEvent } from "@/infrastructure/google-calendar/types";

const summary = "Shopping Assistant walkthrough";

function calendarText(value: string) {
  return value.replaceAll(/[\\;,]/g, "\\$&").replaceAll(/\r\n|\r|\n/g, "\\n");
}

function calendarTime(value: string) {
  return new Date(value)
    .toISOString()
    .replaceAll(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function foldLine(line: string) {
  let result = "";

  let bytes = 0;

  for (const character of line) {
    const size = Buffer.byteLength(character);

    if (bytes + size > 75) {
      result += "\r\n ";
      bytes = 1;
    }

    result += character;
    bytes += size;
  }

  return result;
}

export function walkthroughInvite(
  event: NonNullable<CalendarEvent["invitation"]> & { startsAt: string },
  guest: string,
) {
  const lines = [
    "BEGIN:VCALENDAR",
    "PRODID:-//Freemancodz//Shopping Assistant Walkthrough//EN",
    "VERSION:2.0",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    "UID:" + calendarText(event.uid),
    "DTSTAMP:" + calendarTime(event.timestamp),
    "DTSTART:" + calendarTime(event.startsAt),
    "DTEND:" + calendarTime(event.endsAt),
    "SEQUENCE:" + event.sequence,
    "ORGANIZER:mailto:" + event.organizer,
    "ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:" + guest,
    "SUMMARY:" + summary,
    "DESCRIPTION:" + calendarText("Join on Google Meet: " + event.meetUrl),
    "LOCATION:" + calendarText(event.meetUrl),
    "URL:" + event.meetUrl,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldLine).join("\r\n") + "\r\n";
}
