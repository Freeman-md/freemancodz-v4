# ADR-0010 — Private outreach toolkit registrations

**ACCEPTED** · v1 · recorded and approved 2026-12-15

This decision was approved in the local rollout as ADR-0009. Its registry number changed when the two release histories were joined. The approval and scope carry forward.

## Problem

The approved signup on `/services` needs to remember which visitors requested the free toolkit and confirm registration only after saving it. The current repository has no toolkit registration owner. The contact-request table serves a different purpose and requires a message and a contact name.

## Decision

- A public Next.js Server Action on `/services` accepts one email address. It validates the address before calling the registration service and applies the existing rate limiter using hashed identifiers. On Vercel, the network identifier comes from a validated Vercel-forwarded address. Local previews use a bounded shared bucket.
- Store the trimmed, lower-case email and the first registration time in a dedicated `outreach_toolkit_registrations` table in the existing Postgres database. A unique key and atomic insert make concurrent submissions and retries idempotent. A named Prisma migration enables row-level security and removes direct access for public and API roles. The server-only outreach toolkit module owns writes through its repository and the existing composition root supplies its dependencies.
- The form shows the approved inline confirmation after saving a new or existing registration. Both outcomes look the same to the visitor. Validation, limits and storage failure have honest feedback. Email addresses stay out of responses, logs and analytics.
- The stored addresses are for toolkit delivery. The pre-release form confirms registration on screen. Sending the toolkit and switching to immediate access follow the release decision, once the packaged resource is ready.

## Alternatives and verification

Reusing contact requests would mix separate purposes and require invented contact fields. A separate provider list would add another processor and configuration. A private table uses the existing database and leaves one migration to apply at release. Rollback can remove or disable the form while retaining registrations and migration history.

Verify the migration and private-role denials on disposable Postgres, canonicalised concurrent duplicates, safe rate-limit and failure responses, and the actual browser form. Track completion from persisted unique registrations.

## Scope and approval

Impact **NEW/REVISED ADR REQUIRED** under ARC-002/004/005/007/008/009/010/012/015/016 and STD-012/014/017/018/021/024. [ADR-0007](0007-shared-service-layout-and-walkthrough-booking.md) provides the existing service framing and its public booking scope. This proposal defines the new anonymous write boundary and data owner.

Freeman approved v1 in the 2026-12-15 signup decision with “Approve ADR-0009 v1 for the private Postgres signup”. The scope covers local implementation of the form action, registration storage and migration, durable inline confirmation and disposable verification. Hosted migrations, release email delivery, deployment and merge have separate authorisation.

The independent design review confirmed the approval requirement and identified duplicate handling, private-role denial and truthful browser confirmation as verification requirements. The executor reassessed the approved scope and resumed the form, migration and local verification work against this revision.

## Public entry retirement (M6)

The owner directed withdrawal of the Services archive, including its public toolkit signup and count, in the M6 contract. Private registration records and their custody remain in place; no data deletion or schema migration is authorised by this retirement. ADR-0016 records the historical count display.
