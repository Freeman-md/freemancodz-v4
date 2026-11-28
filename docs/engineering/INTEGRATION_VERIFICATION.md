# Local integration verification

The current commands are `npm run test:database` and `npm run test:browser:portfolio`. Canonical quality and acceptance use the same helper implementations. Follow the [verification contract](VERIFICATION_CONTRACT.md) for prerequisites, evidence validation and the exact retained gates.

Database verification provisions an owned disposable PostgreSQL instance, replays every historical and forward Prisma migration, and seeds the current portfolio. It verifies removal from an existing assistant installation, preservation of Contact messages and unrelated records, additive seed behavior, transaction rollback, service-link ordering, RLS, Contact idempotency and rate-limit concurrency. Unknown/shared targets fail before access.

Browser acceptance builds unmodified production source, starts it on loopback with an identity marker and runs Chromium and WebKit at desktop and phone sizes. It verifies homepage sections, theme persistence, experience-dialog focus return, Work filters, case-study metadata, Contact links and retired APIs returning 404. It also verifies that normal navigation makes no assistant/workflow requests.

The [assistant retirement](../assistant-retirement.md) removes obsolete booking and fake-provider scenarios. Local tests do not call live providers or touch hosted databases. Historical setup receipts under `setup/evidence` remain evidence for their original implementation snapshot.
