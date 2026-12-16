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

## Personalised Workflow Assessment

[ADR-0012](architecture/adr/0012-paid-workflow-assessment.md) uses the configured Google Calendar for 60-minute weekday slots at 12:00 and 13:00 Europe/London, subject to availability. Hosted booking requires Vercel ingress, a matching HTTPS origin and the Vercel client IP header. Booking uses Prisma for rate limits with `RATE_LIMIT_HMAC_SECRET`. Keep that secret stable for accepted-attempt recovery. A private event without a guest is an organiser-visible hold. Verify the contact details and provider state before resolving it manually.

### Price, Stripe and Calendar

- The assessment charges a fixed £100 through hosted Stripe Checkout. Business details are available to the organiser in the Stripe Checkout record. The guest receives a generic calendar invitation with Google Meet, free of intake answers. Keep the webhook and invite configuration in place for previously issued Shopping Assistant Checkouts during cutover.
- Set `STRIPE_SECRET_KEY` to a server-only restricted key that can create and read Checkout Sessions, read and update Payment Intents, and read charges and create refunds. Preview accepts test keys only. Production accepts live keys only.
- Register `POST /api/stripe/walkthrough` on the deployment’s public HTTPS origin as a Stripe webhook for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `refund.failed`. Set its own signing secret as `STRIPE_WEBHOOK_SECRET`. Confirm dashboard delivery. Stripe cannot reach a Preview behind Vercel Authentication unless the webhook is separately reachable.
- All booking flows use `GOOGLE_CALENDAR_ID`. Set it to the test Calendar in Vercel Preview and in the local `.env`. Production uses the main Calendar. The `primary` alias is reserved for Production. Verify the scoped test Calendar before submitting a test booking. Use a test-mode Stripe key and the Preview endpoint’s signing secret.
- Run an authorised test payment, check that the guest gets the Google invite with Meet, then refund before the session. The app receives no card details. Enable Stripe receipts in the Dashboard if desired.

### Local Stripe sandbox test

[ADR-0014](architecture/adr/0014-local-assessment-sandbox-ingress.md) permits opt-in HTTPS on `127.0.0.1` for development. Verify that the effective `DATABASE_URL` points to local Supabase, `GOOGLE_CALENDAR_ID` points to Shopping Assistant Preview, and `STRIPE_SECRET_KEY` belongs to the intended Stripe sandbox. Authorise Stripe CLI for that same sandbox. Run one dev server for this checkout.

Start the signed event listener in a private terminal. This forwards only the events the route handles and filters the signing secret from the displayed output.

```sh
stripe listen --events-from @self \
  --events checkout.session.completed,checkout.session.async_payment_succeeded,refund.failed \
  --forward-to https://127.0.0.1:3443/api/stripe/walkthrough 2>&1 |
  sed -E 's/whsec_[A-Za-z0-9_]+/[redacted]/g'
```

From the project root in a second terminal, pass the listener secret to the Next process. Next loads the remaining settings normally. Use the generated development certificate or the Next HTTPS key and certificate flags for a local certificate that covers `127.0.0.1`.

```sh
assessment_signing_secret=$(stripe listen --print-secret)
if [[ "$assessment_signing_secret" == whsec_* ]]; then
  STRIPE_WEBHOOK_SECRET="$assessment_signing_secret" \
    LOCAL_ASSESSMENT_ORIGIN=https://127.0.0.1:3443 \
    npm run dev -- --hostname 127.0.0.1 --port 3443 --experimental-https
fi
unset assessment_signing_secret
```

Confirm with `lsof -nP -iTCP:3443 -sTCP:LISTEN` that the server listens only on `127.0.0.1`. Open [the assessment form](https://127.0.0.1:3443/services/assessment/book), enter synthetic business details and a test inbox, choose a time, and complete Checkout with a [Stripe test card](https://docs.stripe.com/testing). Match the £100 GBP sandbox payment to a signed event accepted with HTTP 204, one event with a Meet link and the test attendee on Shopping Assistant Preview, and an **Assessment booked** confirmation in the browser. Check a controlled inbox if you also need to verify invitation email delivery.

Refund the matched sandbox payment and cancel the matching test appointment after recording the outcome. Stop the listener and development server. This test covers browser HTTPS origin checks and webhook processing via Stripe CLI. A hosted smoke test covers Vercel ingress and webhook endpoint reachability.

### Recovery and cancellation

Stripe webhook failures return a retryable status. Match a Checkout to the Calendar using the submitted email and time shown in the Stripe Session metadata. Check the Calendar guest list and Meet link before resending the signed event from Stripe. If the selected time is gone before an event is reserved, the app requests one full refund. Watch Stripe events for pending or failed refunds and check the payment before resolving them manually.

For a cancellation requested before the scheduled start, confirm its timestamp, refund the original payment in Stripe, verify Stripe accepted it, then cancel the matching Calendar event and send the calendar update. If Meet or invitation delivery is still unresolved at the appointment time, use the same reconciliation and refund process. Continue watching any pending refund to settlement. An uninvited event with uncertain state remains visible to the organiser. A Calendar ID conflict with an inconclusive read-back requires operator reconciliation in Stripe and Calendar. Do not create a second Calendar event or collect another payment before reconciling the original.

### Previously issued branded Checkouts

Keep `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in place for Shopping Assistant Checkouts that already selected branded delivery. The signed Checkout provides that choice, and the Stripe PaymentIntent email markers govern retries. If the booking receipt calls for reconciliation, match the payment, Calendar event and Resend delivery before manually sending an email. [Branded delivery ADR](architecture/adr/0009-shopping-walkthrough-email-delivery.md)

### Conversion records

Count unique persisted toolkit registrations. For assessments, count distinct live paid Checkouts for `workflow_assessment` with `booking_purpose=workflow_assessment` and `walkthrough_fulfilled=true` on the Payment Intent. Review refunds separately. Page views and the anonymous `workflow_demo_opened` Vercel Analytics event describe engagement. Checkout-status URLs and customer details are excluded from analytics.
