# Portfolio assistant retirement

Freeman requested removal of the existing assistant on 27 November 2026 in the study-abroad planning chat, then delegated local implementation to Main Dev. The requested scope includes the interface, setup, RAG and assistant-only dependencies. The study-abroad walkthrough is separate.

## Impact assessment

Architecture impact is `NONE` for the retained application's ownership and dependency rules. This is an explicitly requested capability retirement under ARC-002, ARC-004, ARC-010 and STD-019/020/022. Prisma remains the migration authority, the composition root assembles retained services, and Contact and published portfolio data retain their module owners. Accepted D1/D2 and their historical approval evidence continue to apply. This work introduces no replacement assistant, architectural exception or additional platform.

The assistant owned all production uses of Meeting, Calendar and the shared draft/approval runner. Their routes, modules and tests are removed together. Contact's stored requests are preserved. Its existing `workflowInstanceId` field remains a unique submission identifier for callers and idempotency, with the foreign key removed so new Contact submissions work independently. The Contact section continues to use email. Resend, Contact notifications and the generic rate-limit library remain independent capabilities.

## Stored data and content

The seed is additive. Omitting a project from JSON leaves its existing database row and service links in place. The forward migration `20261127120000_remove_portfolio_assistant` explicitly retires the `portfolio-assistant` project and its cascading case study and links.

The same migration drops assistant-owned Meeting, workflow instance/review/run/step and vector-document tables. It removes question/draft columns and featured question prompts, and deletes only chat rate-limit counters. Stored Contact messages, their identifiers, other rate-limit counters and unrelated portfolio records survive. Applied migrations and historical extension setup remain intact for replay.

This is destructive decommissioning SQL. A future hosted rollout needs the owner's separate release decision, a verified target and recoverable backup. Existing Calendar events, received emails, provider settings and hosted databases are outside this local task. Once applied, old assistant code requires restoration from backup before rollback.

## Verification scope

Quality retains every gate stage, disposable PostgreSQL identity checks, full migration replay, no-skip TAP validation, independent source build and evidence freshness checks. Browser acceptance now verifies the surviving portfolio in Chromium and WebKit on desktop and phone, including theme persistence, experience-dialog focus, Work filtering, case studies, Contact links and 404 responses from retired endpoints. Assistant-only fake-provider and approval scenarios are removed with their feature. Test failures remain failures.

Exact debt entries for deleted files are removed from the executable baseline because their source no longer exists. Remaining debt is retained. Historical architecture/setup evidence continues to describe its original snapshot.

## Existing work recovery

Before editing, 81 modified/untracked non-secret source, documentation and tooling files were copied to `/private/tmp/freemancodz-assistant-removal-backup-s3e7p61i` with a SHA-256 manifest. That snapshot includes the local chat rate-limit edit and the in-progress verification harness. It can restore individual files without reverting unrelated work.

Local verification results and any unresolved limitations are reported with the handoff. Git publication, hosted migrations and deployment require separate authorization.
