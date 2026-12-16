import { themedEmail } from "./theme";

export function walkthroughPaymentEmail(input: {
  name: string;
  amountPence: number;
  receiptUrl?: string;
}) {
  const amount = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(
    input.amountPence / 100,
  );

  return themedEmail({
    subject: "Payment received · Shopping Assistant walkthrough",
    preview: "Your payment went through. We’re confirming your walkthrough.",
    title: "Payment received",
    paragraphs: [
      `Hi ${input.name}, thanks for your payment for the Shopping Assistant walkthrough.`,
      "We’re confirming your time. We’ll email the calendar invite and Meet link as soon as it’s booked. If the slot is no longer available, you’ll receive a full refund.",
    ],
    details: [
      { label: "Payment", value: amount },
      { label: "Session", value: "Shopping Assistant walkthrough" },
    ],
    action: input.receiptUrl ? { label: "View your receipt", url: input.receiptUrl } : undefined,
  });
}

const timeZone = "Europe/London";

export function walkthroughBookingEmail(input: {
  name: string;
  startsAt: string;
  endsAt: string;
  meetUrl: string;
}) {
  const start = new Date(input.startsAt);

  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone }).format(start);

  const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone });

  return themedEmail({
    subject: "Booking confirmed · Shopping Assistant walkthrough",
    preview: "Your walkthrough is booked. Here’s your Google Meet link.",
    title: "Your walkthrough is booked",
    paragraphs: [
      `Hi ${input.name}, I’m looking forward to hearing how your store handles customer enquiries.`,
      "Bring your store link and a real customer enquiry. Your calendar invite is attached.",
    ],
    details: [
      { label: "Date", value: date },
      { label: "Time", value: time.formatRange(start, new Date(input.endsAt)) + " London time" },
    ],
    action: { label: "Join on Google Meet", url: input.meetUrl },
  });
}

export type WalkthroughEmailTemplates = {
  payment: typeof walkthroughPaymentEmail;
  booking: typeof walkthroughBookingEmail;
};
