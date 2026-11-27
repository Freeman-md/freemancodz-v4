# Integrations

| Integration               | Retained responsibility                                                       | Local verification                                                                             |
| ------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| PostgreSQL through Prisma | Published portfolio records, Contact messages and generic rate-limit counters | Disposable database migration, persistence, privacy and concurrency suites                     |
| Resend                    | Standalone Contact owner notifications                                        | Injected-provider tests cover addressing, idempotency keys, bounded requests and safe failures |
| Vercel                    | Public portfolio build and hosting, plus analytics                            | Local production build and browser acceptance                                                  |

Runtime configuration belongs to `src/infrastructure/config/env.ts`. The database and optional Contact notification variable names are listed in `.env.example`. The portfolio and Contact link work without model or Calendar credentials.

The Contact module currently has no public submission endpoint. The Contact section opens the visitor's email client. Tests of Contact's persistence and notification service establish those existing module seams.

The [retirement notes](assistant-retirement.md) describe assistant/provider removal and the separate hosted rollout decision. Local tests do not establish live provider delivery or deployed behavior.
