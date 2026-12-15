# ADR-0013 — One-time toolkit migration on Vercel

**ACCEPTED** · v1 · 2026-12-15

## Problem

The services release adds `20261215090000_add_outreach_toolkit_registrations`. The production Vercel environment already holds the portfolio database connection and expected target identifiers. The local release shell has no injected production connection. Publishing the new signup form requires the table to exist first.

## Decision

Use the existing guarded Prisma command in the Vercel production build for this rollout. The build runs the command only when the Production environment explicitly sets `PORTFOLIO_RELEASE_MIGRATION=20261215090000_add_outreach_toolkit_registrations`. The command uses the existing production connection and independently configured target checks. Before Prisma can write, it reads the target migration ledger and requires either the named migration as the sole pending migration or a clean ledger with the named migration already applied. Unknown, failed or other pending migrations cause the build to stop before database writes. A database or migration failure stops the Vercel build before traffic is assigned.

Run the required GitHub quality check and verify the hosted Stripe sandbox and separate Calendar before merging. Enable the named flag for the approved release, let the existing main-branch deployment apply the table and switch traffic after a successful build, then remove the flag. Keep the additive table and its migration record during an application rollback. Use the existing cutover recovery plan for payments already started.

Production credentials stay in their existing runtime. Future database changes continue through the ordinary reviewed production migration procedure.

## Impact and verification

Impact **NEW/REVISED ADR REQUIRED** under ARC-009/010/012/015/016 and STD-018/024. Verify the migration guard with a disposable PostgreSQL target for the sole pending migration, an already applied migration and an unrelated pending migration. Verify the exact purpose and target in the production build receipt before declaring the release live.

## Owner decision

Freeman approved v1 on 2026-12-15 with “Approve the one-time guarded production migration”. The approved scope is this release, the existing Vercel Production environment and the named toolkit migration. The executor acknowledged the target, approval and dependency before implementation.
