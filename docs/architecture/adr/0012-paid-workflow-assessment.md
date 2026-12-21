# ADR-0012 — Paid Personalised Workflow Assessment

**ACCEPTED** · v2 · recorded and approved 2026-12-15

[ADR-0017 v1](0017-free-workflow-review-booking.md) replaces the public entry for new £100 assessments once M5 goes live. This record continues to govern issued paid sessions, their recovery and the Calendar scopes accepted in v4.

This decision was approved in the local rollout as ADR-0011. Its registry number changed when the two release histories were joined. The approval and scope carry forward.

## Problem

The service page needs a public £100 assessment booking that collects the approved business details, takes payment and confirms a 60-minute appointment. [ADR-0008](0008-hosted-paid-shopping-appointments.md) already supplies Stripe Checkout, signed fulfilment, Calendar availability, invitation and collision recovery for the Shopping Assistant. Its approval covers that offer.

## Decision

- Keep the offer on `/services` and use a focused assessment booking route for the form, time choice and return status. The assessment succeeds the standalone Shopping Assistant offer. Retire its public page and new booking entry point and redirect the old sales URL to the assessment. Offer 60-minute slots at 12:00 and 13:00 London time on weekdays within the existing seven-day window, subject to Calendar availability and the existing paid booking lead time. Retain the existing production Calendar and the separate non-production Calendar used for paid booking tests.
- Extend the existing paid booking workflow with a distinct assessment purpose, a fixed server-owned charge of 10,000 GBP pence, and independent idempotency and rate-limit identities. Validate and bind the approved contact and business fields, the selected time and the price in signed Stripe Checkout metadata. The organiser can review the business answers on the Checkout record. The customer receives a Calendar invitation with Meet and preparation guidance after booking. Card details stay with Stripe.
- Use the existing Stripe webhook destination and signed events. Verify the fetched checkout purpose, test or live mode, charge and metadata before creating or reconciling the Calendar event. Keep the existing duplicate handling and refund path when a paid slot is unavailable. Report an unpaid, failed, pending or refunded checkout honestly. The browser return reads status and cannot mark the appointment confirmed.
- Continue to honour signed Shopping Assistant Checkout sessions already issued. Route their return status and provider events through the existing recovery rules. A legacy Checkout that selected branded Resend delivery keeps that path under [ADR-0009](0009-shopping-walkthrough-email-delivery.md). New assessments use the Google Calendar invitation. Assessment and Shopping Assistant payment identities stay distinct. Count unique toolkit records and verified assessment Checkouts with an assessment fulfilment marker as the authoritative conversion records. The existing analytics integration can report engagement from entry into the booking flow and, where custom events are available, anonymous interaction events. Exclude private checkout return URLs and customer details from analytics.

Stop issuing Shopping Assistant Checkouts at cutover and check existing payments and invitations before enabling the successor. Both public assessment slots and independent Study Abroad bookings consult the existing production Calendar. Availability and insertion retain the separate-operation race documented in ADR-0007 and ADR-0008. A stable event identity limits retries and same-slot assessment collisions. Reconcile any actual overlap from the Calendar and Stripe records. This decision reuses the existing hosted payment, invitation and refund workflow without adding a payment provider or a database migration.

[ADR-0014](0014-local-assessment-sandbox-ingress.md) adds an opt-in development HTTPS path for sandbox testing on loopback. Hosted booking still requires Vercel ingress.

## Scope and verification

Impact **NEW/REVISED ADR REQUIRED** under ARC-002/004/005/007/008/009/011/012/014/015/016 and STD-012/013/014/017/018/021/024. Confirm field validation, GBP amount and purpose checks, provider retries, duplicate payment delivery, slot-loss refund, accurate return states and unchanged existing booking flows. Run the available local fixture and browser checks. A deployment with a verified Stripe sandbox and separate Calendar is required for provider evidence before release.

Freeman responded to v1 on 2026-12-15 with “Get rid of that Shopping Assistant Service entirely. This one succeeds. The window is gonna be 12:00 - 14:00 as usual, thanks”. That decision replaces v1's coexistence and proposed hours. The executor reassessed v2 and acknowledged the revised local scope before implementation. Hosted changes, merge and production release require separate authorisation.

## v3 · One Calendar setting per environment

**ACCEPTED — ISOLATION CHECK PENDING.** On 2026-12-16, Freeman explicitly approved ADR-0012 v3. The existing selector remains in effect pending the isolation check. This revision covers Calendar selection and test isolation under ARC-009/015/016. [ADR-0008](0008-hosted-paid-shopping-appointments.md) continues to require sandbox isolation.

Use `GOOGLE_CALENDAR_ID` for Study Abroad, assessments and legacy checkout fulfilment. Production points to Freeman’s existing booking calendar. Local development and Preview use the same designated sandbox calendar and a Google identity with write access confined to that calendar. Verify the scoped Preview binding and permissions before attempting a sandbox booking or deploying the selector change there. Require an explicit Calendar ID. Remove `SHOPPING_ASSISTANT_TEST_CALENDAR_ID` and its comparisons after the isolation check. The alternative is to keep two settings and the existing same-ID guard. The single-setting approach moves isolation to Calendar permissions and Vercel environment scoping. Stripe modes, signed webhook verification, existing booking ingress and database schema stay as approved.

Verify both booking paths select the environment’s Calendar with disposable fixtures. Confirm the test identity can create Meet-enabled events in the sandbox and lacks write access to the live calendar before a hosted smoke test. If rollback is needed, restore the previous deployment with its approved Calendar bindings.

On 2026-12-16, a Vercel names-and-scopes check found `GOOGLE_REFRESH_TOKEN` shared across Preview and Production. `GOOGLE_CALENDAR_ID` also has a shared binding, with a Preview override on `feat/services-launch`. The current bindings do not establish sandbox-only authority. Guard removal is blocked until the Preview OAuth grant and Calendar are scoped and verified. Hosted configuration changes require separate authorisation.

## v4 · Shared Google account with scoped Calendar IDs

**ACCEPTED** · 2026-12-16. Freeman approved using the same Google account, setting `GOOGLE_CALENDAR_ID` to the existing test calendar in Preview and Local, and preserving the main calendar in Production. He authorised those settings changes and removal of `SHOPPING_ASSISTANT_TEST_CALENDAR_ID`. This supersedes v3’s requirement for a separate OAuth identity. The same grant can edit both calendars, so isolation depends on the configured ID for each environment. Keep the `primary` alias reserved for production. Verify the scoped Vercel values before removing the old selector. Release and migration behaviour follow the existing approvals.

On 2026-12-16, Dev verified separate, project-wide Preview and Production bindings through Vercel and compared the Calendar identities with the connected Google Calendar account. Preview matched Shopping Assistant Preview. Production matched the primary calendar. Freeman separately confirmed the effective local Supabase and Shopping Assistant Preview targets in his ADR-0014 approval. This verifies binding selection. Provider booking and delivery require their own evidence.
