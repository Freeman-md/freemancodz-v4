# ADR-0009 — Branded Shopping Assistant booking emails

**ACCEPTED** · v1 · 2026-12-11

Impact: **NEW/REVISED ADR REQUIRED** under ARC-015/016. This follow-up replaces only the initial invitation delivery decision for new paid Shopping Assistant bookings in [ADR-0008 v2](0008-hosted-paid-shopping-appointments.md).

## Problem

The live £1 booking sent a native Google Calendar invitation with a Meet link. The portfolio sent no payment confirmation. The owner approved two Freemancodz-branded Resend emails and asked us to verify that only those two arrive. The existing shared Calendar client automatically emails guests when it adds them to an event.

## Decision

- Trigger the payment email from the signed Stripe webhook after verifying the payment. Include the amount and the Stripe receipt link when provided. Then send the booking email once the same Calendar reservation has a Meet link and Resend has accepted the payment email. Reserve the slot even if email delivery needs a retry.
- Keep Google Calendar as the booking record. For these paid bookings, add the guest without the initial Calendar email and send the invitation as an iCalendar attachment through Resend as a `text/calendar; method=REQUEST` MIME part, using the saved event's calendar UID, organizer, attendee, times, sequence and timestamp. Keep the buyer on the Google event so the organizer can send subsequent changes or cancellations from Calendar. Release requires proof that the delivered invite supports RSVP and later changes even when the Resend sender and Calendar organizer have different addresses.
- Stripe records acceptance of each of the two emails. Before the first send of each email, store its payload fingerprint, template version and retry deadline in Stripe. Use a distinct Resend idempotency key for each email. Stripe webhook retry or replay may reuse only an identical provider request within its 24-hour deduplication window. Changed payloads and expired or unresolved sends go to operator reconciliation. Browser confirmation follows Resend acceptance of the booking email. Keep the established refund path when a paid slot is unavailable.
- Bind delivery to the Checkout when it is created. Existing paid Checkouts, the free walkthrough and Study Abroad keep their current Calendar invitation path. Start with the existing Resend sender settings. Before rollout, check the live Stripe receipt setting. Hold rollout if it would add a third email and obtain a separate owner decision before changing an account-wide setting. The count of two applies to the initial successful booking. Refunds and later calendar changes are separate events.

The existing webhook and provider records suffice. This decision introduces no database migration or new job service. Keeping the Google welcome email alongside the two themed emails would send three messages.

## Verification and rollout

- **Success** · Provider integration and sandbox browser/email check. Verify payment acceptance precedes the booking email. Verify the recipient receives exactly two messages with the shared Freemancodz header and footer, the receipt, the correct meeting time, the Meet link and a usable calendar attachment.
- **Edge** · Integration. Replay and overlap signed webhook delivery. Verify one payment email, one booking email and one reservation, including on an old Checkout and with the free and Study Abroad paths preserved. Inspect the raw calendar MIME part and verify RSVP, reschedule and cancellation against the same guest event in Google Calendar and a non-Google calendar. If the current sender and organizer setup cannot pass, return the sender or native-invite decision to the owner.
- **Error** · Integration. Simulate missing Meet data, lost Resend acknowledgement and an expired deduplication window. Payment email failure must not undo a paid reservation. Verify an unavailable slot still refunds and sends no booking confirmation.
- Disable creation of new branded Checkouts for rollback while keeping both settlement paths available to existing Checkouts. Verify the exact candidate with the controlled fixture and sandbox inbox. A separately authorised production smoke verifies the live two-email count because Stripe's sandbox cannot send automatic receipts.

## Approval and dependent work

The owner approved ADR-0009 v1 on 2026-12-11: “Approved. Go ahead with ADR-0009, wire up both Resend emails, and test end to end that exactly two arrive and the calendar invite and Meet link work, thanks.” The approval covers implementation and end-to-end testing of the new delivery path. The executor acknowledged the scoped handoff. Provider adoption remains subject to the verification above, independent review and a separate release decision.
