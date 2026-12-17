# ADR-0016 — Publish the exact daily toolkit signup count

**ACCEPTED** · v1 · approved 2026-12-16 · implementation pending in M4

## Decision

- Use the existing server-side outreach toolkit repository to count unique saved registrations with a timestamp strictly before the start of the current UTC day. Publish only the total on `/services` in the existing badge, starting at `1+ signups`. Hide the badge at zero and when a count is unavailable.
- Replace the seven-signup display baseline, minimum threshold, milestone bands and unavailable-count fallback in [ADR-0011](0011-public-toolkit-signup-milestones.md). Keep its UTC boundary and anonymous aggregate. [ADR-0010](0010-private-outreach-toolkit-registrations.md) still governs persistence, normalization, rate limits and identical confirmation for first-time and duplicate submissions.
- Keep verification registrations in isolated environments. The milestone adds no schema, configuration, public count endpoint or new collection of registration data.

## Rationale and scope

The badge reflects saved registrations from the previous UTC day or earlier. A daily cutoff prevents a visitor from seeing an immediate change after a submission. Exact day-to-day totals at low volume reveal more than grouped milestones.

Impact is **NEW/REVISED ADR REQUIRED** for the public read and display under the existing ARC-002/004/005/007/008/010/014/015/016 and STD-012/014/017/018/021/024 boundaries. Freeman approved the M4 plan with “PLEASE IMPLEMENT THIS PLAN” on 2026-12-16. Its signup decision states “Show the real unique total from saved registrations before the UTC cutoff. The first eligible row displays `1+ signups`. Hide the badge at zero or when the count is unavailable.” [Owner decision in the project conversation](thread://01a278e0-b7af-74f2-94ac-8c496cbdf375?hostId=local)

This covers the badge and its tests. M4 records merge and release authorisation separately. The executor must acknowledge this revision before changing the aggregate.

## Verification

Test zero, one, totals above one, exact UTC cutoff exclusion, count failure, and concurrent or case-variant duplicates using disposable Postgres. Compare first and repeat confirmation. Confirm the public response and analytics expose no address or individual registration status and that a same-day save does not change the public total.
