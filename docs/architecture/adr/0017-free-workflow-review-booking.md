# ADR-0017 · Book the free Workflow Review directly in Calendar

**ACCEPTED** · v1 · approved 2026-12-21 · implementation and verification pending in M5

Origin: M5 v1, M5-02. Partially supersedes [ADR-0012 v2](0012-paid-workflow-assessment.md) for new bookings when M5 goes live. Impact: **NEW/REVISED ADR REQUIRED**.

## Problem and evidence

Freeman approved a free 30-minute review which replaces the £100 Assessment for new visitors. ADR-0012 v2 authorises public paid booking and makes verified Stripe payment a prerequisite for Calendar fulfilment. `src/app/services/assessment/book/actions.ts` starts Checkout, `src/infrastructure/config/env.ts` requires Stripe for readiness, and `src/modules/walkthrough-booking/checkout-fulfilment.ts` gates reservations on verified payment. The booking page currently uses Checkout as the record of business intake.

ADR-0007 v1 establishes the shared reservation and invitation pipeline and its earlier bounded public free-booking pattern. It applies to the former Shopping Assistant, so the new review needs a scoped successor decision. ADR-0012 v4 and ADR-0014 v1 govern Calendar scope and local HTTPS ingress.

## Proposed decision

- Create a distinct free review operation in the walkthrough-booking module and wire it through the existing composition root and assessment booking route. Keep the existing Calendar adapter and persisted public rate-limit store. Offer 30-minute London-time slots on weekdays between 12:00 and 14:00 in the current seven-day window with at least 45 minutes' notice. Validate name, email and the chosen slot at the action boundary. Freeman collects business context and tools during the call.
- Permit the Calendar write once the free review request passes trusted-ingress, validation, rate-limit and current-availability checks. Preserve the existing trusted Vercel origin/IP and opt-in loopback HTTPS model. Reuse the public limits for the review purpose: 20 availability reads per 10 minutes per IP, 5 submissions per 15 minutes per IP, and 2 new attempts per recipient per day plus 4 globally per hour. Free readiness depends on the existing Calendar and rate-limit setup. Preserve mode checks and signature verification at the paid boundary.
- Reserve and reconcile through Calendar with a stable review-specific slot identity and a server-bound attempt proof. Reuse the existing conditional invitation and read-back so a retry resolves the same event and verifies the intended guest. Reuse the established slot recovery pattern when Calendar confirms an earlier event was moved or cancelled. Confirm only with a matching event, Meet and verified guest. Use the existing native Calendar invitation as the single automatic confirmation and populate it with fixed preparation copy. Store only the fields needed to book, and keep personal data and provider identifiers out of logs, analytics and public URLs.
- Keep issued Assessment and Shopping Assistant sessions on their existing receipt, fulfilment, refund and email paths with their original purpose, signature, price and duration. Private Study Abroad bookings still use their existing invitation workflow. ADR-0012 v4 still selects **Shopping Assistant Preview** for Preview and Local, and Freeman's main calendar for Production via `GOOGLE_CALENDAR_ID`.

## Trade-offs and rollout

Calendar remains the booking record. The lightweight form drops pre-call business intake from Checkout, so there is no need to introduce a private intake store or send customer-entered notes in invitations. Keeping zero-price Stripe Checkout would preserve Checkout intake, with an extra payment-provider step and Stripe readiness on the free flow. The existing Calendar method rechecks availability just before writing. Availability reads and writes from independent processes are still separate operations. Review-specific identity and matching retries limit collisions within the new flow.

The change uses existing configuration, providers and persistence. Cutover replaces the new-booking form and its public offer links together while retaining paid return and webhook handling. If rollback is necessary, use the previous verified Vercel release and reconcile any confirmed free meetings already in Calendar before reopening booking changes. Calendar records persist through an application rollback.

Verify with disposable fixture checks for request guards, concurrent same-slot submissions, retries and paid compatibility, and actual end-to-end Vercel Preview evidence of a Calendar event, Meet link, guest confirmation and one received email. The existing create-then-invite API is described in [Google Calendar event insertion](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert) and [event updates](https://developers.google.com/workspace/calendar/api/v3/reference/events/patch).

## Approval and dependent work

- **Rules** ARC-004/008/009/011/014/015/016 and STD-012/014/021/023/024.
- **Owner decision** Freeman approved v1 on 2026-12-21 in the [Orchestrator thread](thread://01a278e0-b7af-74f2-94ac-8c496cbdf375?hostId=local), turn `01a29960-bb76-7953-b436-9020c041c947`: “Good. I approve ADR-0017 v1. Once Dev hands back the CTA, activate M5 and tell Dev to Run Active Milestone, thanks.” Reviewed proposal SHA-256 `7dfc996395561ec4899f31c214956809a8c68bc8e20a0de0f0a5199090d97eba`. ADR-0012 remains authoritative for existing paid sessions and Calendar scoping.
- **Affected work** M5-02 direct booking and associated tests. The approved CTA design handoff can continue independently.
- **Propagation and resumption** The registry, architecture and M5 v1 carry the accepted scope and required checks. Dev records its own impact assessment and acknowledgement of ADR-0017 v1 in the milestone handoff before implementation. Implementation, hosted verification and independent review evidence belong to the M5 PR.
- **Merge, release and hosted action** Authority comes from the milestone contract. This proposal records the booking boundary only.
