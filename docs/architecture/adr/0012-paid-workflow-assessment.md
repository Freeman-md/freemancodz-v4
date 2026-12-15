# ADR-0012 — Paid Personalised Workflow Assessment

**ACCEPTED** · v2 · recorded and approved 2026-12-15

This decision was approved in the local rollout as ADR-0011. Its registry number changed when the two release histories were joined. The approval and scope carry forward.

## Problem

The service page needs a public £100 assessment booking that collects the approved business details, takes payment and confirms a 60-minute appointment. [ADR-0008](0008-hosted-paid-shopping-appointments.md) already supplies Stripe Checkout, signed fulfilment, Calendar availability, invitation and collision recovery for the Shopping Assistant. Its approval covers that offer.

## Decision

- Keep the offer on `/services` and use a focused assessment booking route for the form, time choice and return status. The assessment succeeds the standalone Shopping Assistant offer. Retire its public page and new booking entry point and redirect the old sales URL to the assessment. Offer 60-minute slots at 12:00 and 13:00 London time on weekdays within the existing seven-day window, subject to Calendar availability and the existing paid booking lead time. Retain the existing production Calendar and the separate non-production Calendar used for paid booking tests.
- Extend the existing paid booking workflow with a distinct assessment purpose, a fixed server-owned charge of 10,000 GBP pence, and independent idempotency and rate-limit identities. Validate and bind the approved contact and business fields, the selected time and the price in signed Stripe Checkout metadata. The organiser can review the business answers on the Checkout record. The customer receives a Calendar invitation with Meet and preparation guidance after booking. Card details stay with Stripe.
- Use the existing Stripe webhook destination and signed events. Verify the fetched checkout purpose, test or live mode, charge and metadata before creating or reconciling the Calendar event. Keep the existing duplicate handling and refund path when a paid slot is unavailable. Report an unpaid, failed, pending or refunded checkout honestly. The browser return reads status and cannot mark the appointment confirmed.
- Continue to honour signed Shopping Assistant Checkout sessions already issued. Route their return status and provider events through the existing recovery rules. A legacy Checkout that selected branded Resend delivery keeps that path under [ADR-0009](0009-shopping-walkthrough-email-delivery.md). New assessments use the Google Calendar invitation. Assessment and Shopping Assistant payment identities stay distinct. Count unique toolkit records and verified assessment Checkouts with an assessment fulfilment marker as the authoritative conversion records. The existing analytics integration can report engagement from entry into the booking flow and, where custom events are available, anonymous interaction events. Exclude private checkout return URLs and customer details from analytics.

Stop issuing Shopping Assistant Checkouts at cutover and check existing payments and invitations before enabling the successor. Both public assessment slots and independent Study Abroad bookings consult the existing production Calendar. Availability and insertion retain the separate-operation race documented in ADR-0007 and ADR-0008. A stable event identity limits retries and same-slot assessment collisions. Reconcile any actual overlap from the Calendar and Stripe records. This decision reuses the existing hosted payment, invitation and refund workflow without adding a payment provider or a database migration.

## Scope and verification

Impact **NEW/REVISED ADR REQUIRED** under ARC-002/004/005/007/008/009/011/012/014/015/016 and STD-012/013/014/017/018/021/024. Confirm field validation, GBP amount and purpose checks, provider retries, duplicate payment delivery, slot-loss refund, accurate return states and unchanged existing booking flows. Run the available local fixture and browser checks. A deployment with a verified Stripe sandbox and separate Calendar is required for provider evidence before release.

Freeman responded to v1 on 2026-12-15 with “Get rid of that Shopping Assistant Service entirely. This one succeeds. The window is gonna be 12:00 - 14:00 as usual, thanks”. That decision replaces v1's coexistence and proposed hours. The executor reassessed v2 and acknowledged the revised local scope before implementation. Hosted changes, merge and production release require separate authorisation.
