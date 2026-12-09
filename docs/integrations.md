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

The Shopping Assistant uses the separate public store `freemancodz-v4-public-media`. Keep the prior matching set under `shopping-assistant/archive/<version>/`. Upload the approved PNG poster to `shopping-assistant/current/poster.png` and English WebVTT to `shopping-assistant/current/captions.vtt` first. Upload the landscape MP4 to `shopping-assistant/current/walkthrough.mp4` last. The page checks the MP4 URL to decide when to show the player.

Use `cacheControlMaxAge: 60` (Vercel’s [minimum cache duration](https://vercel.com/docs/vercel-blob/public-storage#configuring-cache-duration)). Allow 60 seconds for propagation before checking the matching assets at their fixed URLs in a fresh browser session. After upload, verify MIME types, byte ranges, caption playback and the booking handoff on the existing deployment. Study Abroad keeps its independent private store and credential.
