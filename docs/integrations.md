# Integrations

| Integration               | Retained responsibility                                                       | Local verification                                                                             |
| ------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| PostgreSQL through Prisma | Published portfolio records, Contact messages and generic rate-limit counters | Disposable database migration, persistence, privacy and concurrency suites                     |
| Resend                    | Standalone Contact owner notifications                                        | Injected-provider tests cover addressing, idempotency keys, bounded requests and safe failures |
| Vercel                    | Public portfolio build and hosting, plus analytics                            | Local production build and browser acceptance                                                  |

Runtime configuration belongs to `src/infrastructure/config/env.ts`. The database and optional Contact notification variable names are listed in `.env.example`. The portfolio and Contact link work without model or Calendar credentials.

The [Study Abroad walkthrough](architecture/adr/0004-study-abroad-uuid-access.md) uses `AIRTABLE_DEMO_READ_TOKEN` with `data.records:read` on Cold Outreach Pipeline v2. `BLOB_READ_WRITE_TOKEN` comes from the connected private portfolio store and stays on the server. The current files are `study-abroad/v3/walkthrough.mp4` and `study-abroad/v3/captions.vtt`. To publish a new cut, upload both files under its versioned prefix and update the prefix in the [Study Abroad constants](../src/modules/study-abroad/constants.ts).

The Contact module currently has no public submission endpoint. The Contact section opens the visitor's email client. Tests of Contact's persistence and notification service establish those existing module seams.

The [retirement notes](assistant-retirement.md) describe assistant/provider removal and the separate hosted rollout decision. Local tests do not establish live provider delivery or deployed behavior.
