# Integrations

| Integration               | Retained responsibility                                                       | Local verification                                                                             |
| ------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| PostgreSQL through Prisma | Published portfolio records, Contact messages and generic rate-limit counters | Disposable database migration, persistence, privacy and concurrency suites                     |
| Resend                    | Standalone Contact owner notifications                                        | Injected-provider tests cover addressing, idempotency keys, bounded requests and safe failures |
| Vercel                    | Public portfolio build and hosting, plus analytics                            | Local production build and browser acceptance                                                  |

Runtime configuration belongs to `src/infrastructure/config/env.ts`. The database and optional Contact notification variable names are listed in `.env.example`. The portfolio and Contact link work without model or Calendar credentials.

The [Study Abroad walkthrough](architecture/adr/0004-study-abroad-uuid-access.md) reads the private Blob assets with `BLOB_READ_WRITE_TOKEN`. To publish a new cut, upload its MP4 and captions together and update the prefix in the [Study Abroad constants](../src/modules/study-abroad/constants.ts).

[Study Abroad booking](architecture/adr/0005-study-abroad-call-booking.md) uses `AIRTABLE_TOKEN` for record reads and writes in Cold Outreach Pipeline v2. Set this variable before deploying the booking build. Scope the token to that base with `data.records:read` and `data.records:write`, under an Airtable identity that can edit Prospect Calls. The Google configuration uses `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` and `GOOGLE_CALENDAR_ID`. The OAuth grant must allow FreeBusy and event writes on the configured calendar. Verify that the calendar supports Google Meet before rollout.

Exported Google credentials take priority over `.env.local`. To use the project's local Google settings, stop the dev server and restart with those shell overrides cleared for this command.

```sh
env -u GOOGLE_CLIENT_ID -u GOOGLE_CLIENT_SECRET -u GOOGLE_REFRESH_TOKEN -u GOOGLE_CALENDAR_ID npm run dev
```

After saving the call, the app rechecks Calendar for the Meet link and sends the invitation as soon as the link is ready. If the invitation is still pending, **Retry invitation** checks the same event. For a pending booking, retry the same submission so the app can look up its Calendar event and Airtable row. For an operator check, match the call's Calendar Event ID to the organiser's calendar and inspect the guest list. Investigate an uncertain or unmatched event before creating a replacement.

The Contact module currently has no public submission endpoint. The Contact section opens the visitor's email client. Tests of Contact's persistence and notification service establish those existing module seams.

The [retirement notes](assistant-retirement.md) describe assistant/provider removal and the separate hosted rollout decision. Local tests do not establish live provider delivery or deployed behavior.

## Hosted Preview

Feature-branch deployments inherit the project-wide Vercel Preview variables unless an intentional branch override exists. Preview uses the separate Supabase Preview project and the **Shopping Assistant Preview** calendar; Stripe uses test mode where applicable. Before testing, verify the exact deployment's commit and effective bindings without exposing configuration values. Reuse the existing settings and access; treat an unexpected target or inaccessible binding as a blocker. [ADR-0012 v4](architecture/adr/0012-paid-workflow-assessment.md#v4--shared-google-account-with-scoped-calendar-ids) records the Calendar separation, and the [portfolio seed guide](portfolio-content-system.md) documents the guarded Preview operator target.

## Free Workflow Review

[ADR-0017](architecture/adr/0017-free-workflow-review-booking.md) uses the configured Calendar for free 30-minute reviews on weekdays between 12:00 and 14:00 Europe/London, in the current seven-day window with more than 45 minutes’ notice. The Services CTA leads to [the review form](/services/assessment/book). The visitor enters only a name, email and chosen time. The Calendar invitation contains fixed preparation copy. The written assessment follows from Freeman.

Hosted booking requires Vercel ingress, a matching HTTPS origin and Vercel’s client IP header. Calendar and the existing rate-limit store are required. Keep `RATE_LIMIT_HMAC_SECRET` stable so an accepted attempt can be recovered. A pending booking can be retried from the same form and slot. Confirm an organiser-visible hold against Calendar before replacing it.

### Preview and local verification

1. Verify the exact PR-head Vercel Preview, approved access, the separate Preview database and that the effective `GOOGLE_CALENDAR_ID` points to **Shopping Assistant Preview**. Production uses the main Calendar. Keep test visits and events in Preview.
2. Open Services, use **Book a free review**, and choose an available time using a controlled test inbox. Confirm the browser shows the time only after the test Calendar event has a ready Meet link and matching guest.
3. Verify actual receipt of one Google Calendar invitation for the event, then repeat the same attempt and check for one matching event and one email. Record redacted evidence. Cancel the test event after recording its disposition.
4. For a local rehearsal, verify the local Supabase and test Calendar targets. The opt-in loopback HTTPS path uses the normal application configuration loader:

```sh
LOCAL_ASSESSMENT_ORIGIN=https://127.0.0.1:3443 \
  npm run dev -- --hostname 127.0.0.1 --port 3443 --experimental-https
```

Check the listener is on `127.0.0.1`. Use the browser at [the local review URL](https://127.0.0.1:3443/services/assessment/book) with synthetic details and the controlled inbox. [ADR-0014](architecture/adr/0014-local-assessment-sandbox-ingress.md) governs the existing local ingress. The free review has its own readiness check and needs no Stripe configuration.

### Previously issued paid assessments and Shopping Assistant Checkouts

[ADR-0012](architecture/adr/0012-paid-workflow-assessment.md) remains authoritative for issued £100 assessments and their existing 60-minute booking schedule. Keep Stripe mode checks, `STRIPE_SECRET_KEY` and the endpoint’s own `STRIPE_WEBHOOK_SECRET`. Preview uses test mode and Production uses live mode. Preserve signed delivery to `POST /api/stripe/walkthrough` for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `refund.failed`. Use preissued synthetic fixtures for payment and refund regressions. Review the scoped Calendar and provider records before retrying an actual issued payment.

### Recovery and cancellation

Stripe webhook failures return a retryable status. Match a Checkout to the Calendar using the submitted email and time shown in the Stripe Session metadata. Check the Calendar guest list and Meet link before resending the signed event from Stripe. If the selected time is gone before an event is reserved, the app requests one full refund. Watch Stripe events for pending or failed refunds and check the payment before resolving them manually.

For a cancellation requested before the scheduled start, confirm its timestamp, refund the original payment in Stripe, verify Stripe accepted it, then cancel the matching Calendar event and send the calendar update. If Meet or invitation delivery is still unresolved at the appointment time, use the same reconciliation and refund process. Continue watching any pending refund to settlement. An uninvited event with uncertain state remains visible to the organiser. A Calendar ID conflict with an inconclusive read-back requires operator reconciliation in Stripe and Calendar. Do not create a second Calendar event or collect another payment before reconciling the original.

### Previously issued branded Checkouts

Keep `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in place for Shopping Assistant Checkouts that already selected branded delivery. The signed Checkout provides that choice, and the Stripe PaymentIntent email markers govern retries. If the booking receipt calls for reconciliation, match the payment, Calendar event and Resend delivery before manually sending an email. [Branded delivery ADR](architecture/adr/0009-shopping-walkthrough-email-delivery.md)

### Conversion records

The retired toolkit registrations remain private; the public signup and count were withdrawn in M6. The anonymous `workflow_review_booked` event is emitted after a confirmed reservation with a verified guest. Reconcile counts with the configured Calendar when needed. Track previously issued paid assessments separately and review their refunds. Page views and `workflow_demo_opened` describe engagement. Checkout-status URLs and guest details are excluded from analytics.
