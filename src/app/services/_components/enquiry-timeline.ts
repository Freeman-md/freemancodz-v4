export const enquiryDuration = 12.29;

export const enquiryFields = [
  { label: "Name", value: "Sam Morgan", start: 0.25, end: 0.69 },
  { label: "Email", value: "sam@example.com", start: 0.77, end: 1.46 },
  {
    label: "Message",
    value: "Hi, do you have any availability this week?",
    start: 1.54,
    end: 2.85,
  },
] as const;

export const enquiryActions = ["Triage it", "Reply promptly", "Process the request"] as const;
