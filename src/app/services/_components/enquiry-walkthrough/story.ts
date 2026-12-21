export const enquiry = "Hi, do you have any availability this week?";
export const reply = "Hi Sam, Thursday at 2:00 pm is available. Would that work for you?";
export const slot = "Thursday · 2:00 pm";

export const enquirySteps = [
  { label: "Receive", end: 4 },
  { label: "Log the enquiry", end: 9 },
  { label: "Alert the bookings adviser", end: 14 },
  { label: "Check availability", end: 19 },
  { label: "Draft the reply", end: 25 },
  { label: "Send and update", end: 33 },
] as const;
