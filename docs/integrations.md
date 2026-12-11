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

## Shopping Assistant walkthrough

[ADR-0007](architecture/adr/0007-shared-service-layout-and-walkthrough-booking.md) uses the configured Google Calendar. Public booking requires Vercel ingress, matching HTTPS origin, the Vercel client IP header and working Prisma access to the existing rate limits with `RATE_LIMIT_HMAC_SECRET`. Keep that secret stable for accepted-attempt recovery. A private event without a guest is an organiser-visible hold. Verify the contact details and provider state before resolving it manually.

### Price, Stripe and Calendar

- Set `SHOPPING_ASSISTANT_PRICE_PENCE` to a GBP amount in pence. The default is `500`. Set `0` for free booking through the same Calendar. A positive price without Stripe configuration shows the contact email. Keep Stripe configuration and the endpoint in place until in-flight Checkouts settle.
- Set `STRIPE_SECRET_KEY` to a server-only restricted key that can create and read Checkout Sessions, read and update Payment Intents, and read charges and create refunds. Preview accepts test keys only. Production accepts live keys only.
- Register `POST /api/stripe/walkthrough` on the deployment’s public HTTPS origin as a Stripe webhook for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `refund.failed`. Set its own signing secret as `STRIPE_WEBHOOK_SECRET`. Confirm dashboard delivery. Stripe cannot reach a Preview behind Vercel Authentication unless the webhook is separately reachable.
- For a hosted test, set `SHOPPING_ASSISTANT_TEST_CALENDAR_ID` in Preview to a sandbox Calendar writable through the existing Google OAuth grant and capable of creating Meet links. Use the production Calendar’s concrete ID in `GOOGLE_CALENDAR_ID` for the comparison instead of `primary`. Verify in Google Calendar that the sandbox ID belongs to a different calendar. Use a test-mode Stripe key and a separate test endpoint secret. Set the Preview and Production values separately.
- Run an authorised test payment, check that the guest gets the Google invite with Meet, then refund before the session. The app receives no card details. Enable Stripe receipts in the Dashboard if desired.

### Recovery and cancellation

Stripe webhook failures return a retryable status. Match a Checkout to the Calendar using the submitted email and time shown in the Stripe Session metadata. Check the Calendar guest list and Meet link before resending the signed event from Stripe. If the selected time is gone before an event is reserved, the app requests one full refund. Watch Stripe events for pending or failed refunds and check the payment before resolving them manually.

For a cancellation requested before the scheduled start, confirm its timestamp, refund the original payment in Stripe, verify Stripe accepted it, then cancel the matching Calendar event and send the calendar update. If Meet or invitation delivery is still unresolved at the appointment time, use the same reconciliation and refund process. Continue watching any pending refund to settlement. An uninvited event with uncertain state remains visible to the organiser. A Calendar ID conflict with an inconclusive read-back requires operator reconciliation in Stripe and Calendar. Do not create a second Calendar event or collect another payment before reconciling the original.

### Demo media

The Shopping Assistant uses the separate public store `freemancodz-v4-public-media`. Keep the prior matching set under `shopping-assistant/archive/<version>/`. Upload the approved PNG poster to `shopping-assistant/current/poster.png` and English WebVTT to `shopping-assistant/current/captions.vtt` first. Upload the landscape MP4 to `shopping-assistant/current/walkthrough.mp4` last. The booking section remains available if video playback fails.

Use `cacheControlMaxAge: 60` (Vercel’s [minimum cache duration](https://vercel.com/docs/vercel-blob/public-storage#configuring-cache-duration)). Allow 60 seconds for propagation before checking the matching assets at their fixed URLs in a fresh browser session. After upload, verify MIME types, byte ranges, caption playback and the booking handoff on the existing deployment. Study Abroad keeps its independent private store and credential.

- [ADR-0009](architecture/adr/0009-shopping-walkthrough-email-delivery.md) opts new paid Checkouts into two branded emails with `SHOPPING_ASSISTANT_BRANDED_EMAILS=true`. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in the same environment. Keep the flag off until the Stripe receipt setting, calendar attachment and inbox count have passed verification. Use a branch-scoped sending key for Preview and its isolated Calendar.
- The signed Checkout delivery version and Stripe PaymentIntent email markers protect replay. If `shopping_assistant.email_needs_attention` appears, check the PaymentIntent markers and Resend delivery evidence before manually recovering delivery. A payment email failure does not release the calendar hold. When a lost slot triggers a refund, the app stops booking mail and any unconfirmed receipt can be reconciled in Stripe and Resend. Switching off the flag restores the previous path for new Checkouts. Keep Resend configuration in place for in-flight branded Checkouts.
