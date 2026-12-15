# ADR-0013 — One-time toolkit migration on Vercel

**ACCEPTED** · v2 · 2026-12-15

## Problem

The services release adds `20261215090000_add_outreach_toolkit_registrations`. The production Vercel environment already holds the portfolio database connection and expected target identifiers. The local release shell has no injected production connection. Publishing the new signup form requires the table to exist first.

## Initial decision (v1)

Use the existing guarded Prisma command in the Vercel production build for this rollout. The build runs the command only when the Production environment explicitly sets `PORTFOLIO_RELEASE_MIGRATION=20261215090000_add_outreach_toolkit_registrations`. The command uses the existing production connection and independently configured target checks. Before Prisma can write, it reads the target migration ledger and requires either the named migration as the sole pending migration or a clean ledger with the named migration already applied. Unknown, failed or other pending migrations cause the build to stop before database writes. A database or migration failure stops the Vercel build before traffic is assigned.

Run the required GitHub quality check and verify the hosted Stripe sandbox and separate Calendar before merging. Enable the named flag for the approved release, let the existing main-branch deployment apply the table and switch traffic after a successful build, then remove the flag. Keep the additive table and its migration record during an application rollback. Use the existing cutover recovery plan for payments already started.

Production credentials stay in their existing runtime. Future database changes continue through the ordinary reviewed production migration procedure.

## Impact and verification

Impact **NEW/REVISED ADR REQUIRED** under ARC-009/010/012/015/016 and STD-018/024. Verify the migration guard with a disposable PostgreSQL target for the sole pending migration, an already applied migration and an unrelated pending migration. Verify the exact purpose and target in the production build receipt before declaring the release live.

## Owner decision

Freeman approved v1 on 2026-12-15 with “Approve the one-time guarded production migration”. The approved scope is this release, the existing Vercel Production environment and the named toolkit migration. The executor acknowledged the target, approval and dependency before implementation.

## Production revision (v2)

The first Vercel Production build stopped before Prisma wrote. The verified ledger has two pending migrations and zero failed or unknown entries. Alongside the additive toolkit table, the ledger still has `20261127120000_remove_portfolio_assistant`. Its SQL drops legacy meetings, workflow and search tables and removes the stored portfolio-assistant project. That decommissioning has separate backup and approval requirements.

For this release, defer that exact retirement migration. Run the approved toolkit migration through Prisma’s normal deployment command with a temporary migration directory containing the unchanged files for every recorded applied migration and the named toolkit migration. Use the existing verified Production connection and the same Prisma ledger. Reject unknown or failed history and any pending migration outside the two named here. After applying the signup table, verify that Prisma recorded it and that the retirement migration is still pending. An ordinary production migration later still sees the complete checked-in history.

Use the same one-time Vercel flag and clear it after the release. Verify the projected history in disposable PostgreSQL, including rejection of an unexpected pending migration, the resulting ledger and the database’s row-level security. The unchanged retirement SQL remains a separate production decision.

Freeman approved v2 on 2026-12-15 with “Approve the signup-only rollout”. The executor acknowledged the exact two named migrations, the verified Production target and the disposable checks before implementing the revised deployment command.
