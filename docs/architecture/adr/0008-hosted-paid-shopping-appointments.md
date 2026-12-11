# ADR-0008 — Stripe Checkout for Shopping Assistant appointments

**ACCEPTED** · v2 · 2026-12-11

For new paid Checkouts that opt in to branded delivery, [ADR-0009](0009-shopping-walkthrough-email-delivery.md) supersedes the initial invitation sender. The rest of this decision remains authoritative.

## Problem

The approved offer is a £5, 25-minute working session with a three-bullet email follow-up within one working day. The business Google Calendar showed an upgrade prompt for native paid appointment schedules. The owner directed us to integrate Stripe and make the price and paywall configurable.

## Decision

- The portfolio uses the existing rate-limited availability and booking UI. Google Calendar remains the booking record and sends the Meet invitation. Shopping Assistant uses 25-minute meetings with half-hour start times. Study Abroad keeps its original schedule and UUID/Airtable boundary.
- Stripe Checkout accepts card payment on Stripe and closes before the selected time. The site owns the price in GBP pence. A positive value requires Stripe, zero books the same session free, and missing Stripe configuration offers an email option. The portfolio does not receive payment card details.
- The public action checks the slot before Checkout and binds the amount, contact details and time in server-signed Checkout metadata. The Stripe webhook re-fetches the session and verifies mode, amount, currency and paid status before fulfilling. A browser return is never confirmation.
- Calendar event IDs bind a paid slot to its accepted Checkout. Each signed Checkout is pinned to its selected event ID and Stripe records completed invitations. A slot checked out again after a verified cancellation or move uses a successor ID. An old Checkout with a matching moved event leaves the organiser’s change in place. Uncertain Calendar outcomes are read back before repeating a write. A matching booking can resume through webhook delivery. If no event was created and the slot is no longer available, Stripe records the refund decision and issues an idempotent full refund. The operator handles requested cancellations and failed refunds using Stripe and Calendar.
- Stripe sandbox payment fulfilment on hosted Preview requires a separate Calendar. The project uses the existing database for rate limits only. Stripe and Calendar remain the sources of truth for their records.

Calendar availability checking and event insertion are separate operations. [ADR-0007](0007-shared-service-layout-and-walkthrough-booking.md) records the shared Calendar race. A stable paid event ID bounds normal retries and Checkout collisions, while an external Calendar write can still overlap during insertion. Resolve an observed clash from the Calendar and Stripe records. [Google Calendar event identity](https://developers.google.com/workspace/calendar/api/v3/reference/events)

## Approval and propagation

Version 1 proposed a Google-hosted paid appointment URL. The owner approved the offer and then replaced that implementation direction on 2026-12-11: “Use the Stripe to integrate what needs to be integrated. And leave setting the live key if I need to. Everything else, get it done. I should be able to easily change the price, or remove the paywall with a simple setting or env variable.” Record the signed-webhook, payment and refund verification on the M3 PR. Hosted credentials and production release remain separate from the implementation.

[ADR-0005](0005-study-abroad-call-booking.md), [ADR-0006](0006-study-abroad-media-publishing.md) and [ADR-0007](0007-shared-service-layout-and-walkthrough-booking.md) remain authoritative for the shared service frame, media and Study Abroad flow. This decision extends ADR-0007’s public Shopping Assistant flow with payment.
