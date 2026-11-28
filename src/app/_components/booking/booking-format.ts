export function formatSlotTime(startsAt: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(startsAt));
}

export function formatBookingDate(date: string, timeZone = "UTC") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function formatBookingTime(startsAt: string, timeZone: string) {
  return `${formatBookingDate(startsAt, timeZone)} at ${formatSlotTime(startsAt, timeZone)}, ${timeZone}`;
}
