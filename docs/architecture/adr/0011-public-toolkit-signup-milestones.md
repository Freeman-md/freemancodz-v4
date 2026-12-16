# ADR-0011 — Public toolkit signup milestones

**ACCEPTED** · v1 · recorded and approved 2026-12-15

[ADR-0016](0016-exact-outreach-toolkit-signup-count.md) supersedes this record's display baseline, threshold, bands and unavailable-count fallback. The UTC boundary and anonymous aggregate carry forward.

This decision was approved in the local rollout as ADR-0010. Its registry number changed when the two release histories were joined. The approval and scope carry forward.

## Problem

The toolkit signup needs a badge that grows from real registrations. [ADR-0010 v1](0010-private-outreach-toolkit-registrations.md) keeps confirmation identical for first-time and repeat submissions. An immediate public increase after each unique submission would reveal whether an address was previously registered.

## Decision

- Use the existing server-side outreach toolkit service and repository to count unique persisted registrations from before the current UTC day. Read and render the result on `/services`. The page exposes only a minimum milestone, beginning at “7+ signups”, then “10+ signups”, “20+ signups” and successive multiples of ten. Show the first milestone after seven real registrations are recorded. The form continues to confirm only after persistence and returns the same result for new and repeat emails.
- If seven registrations were collected elsewhere for this toolkit, use a verified source before incorporating them. Import them only through a separately authorised operation that normalises and deduplicates them against the same store. Keep test registrations in disposable databases. When the count is below seven or unavailable, hide the public badge.
- The public milestone can lag actual registrations. This reduces how much a visitor can infer from timing at low volumes. An exact immediate count would need a change to how registrations are verified. A manually updated badge would avoid a new read but would not follow registrations automatically.

## Scope and verification

Impact **NEW/REVISED ADR REQUIRED** under ARC-002/004/005/007/008/010/014/015/016 and STD-012/014/017/018/021/024. This adds a bounded anonymous aggregate read from the existing private data owner. ADR-0010 remains authoritative for storage, access and the form. Approval covers the local read and rendered display only.

Verify the cutoff and milestones on disposable Postgres, including concurrent duplicate registrations, count failure, identical confirmation and rendered badge behaviour. The badge can be removed without affecting stored registrations.

Freeman approved v1 on 2026-12-15 with “Approve ADR-0010 v1 for daily signup milestones” and confirmed that seven is the first milestone, with no existing registrations to import. The bound work is the server-side milestone read and local display for `/services`. The executor reassessed and acknowledged this scope before implementation. Hosted changes, imports, deployment and merge require separate authorisation.

## Owner's display decision

Freeman clarified “the badge must be there already and starts at 7 and increases as people signup from 7 instead of 0”. The badge starts at “7+ signups” and applies the approved daily milestones to seven plus the unique registrations before the UTC cutoff. The seven is a display baseline only. The persisted registration total and conversion reporting use actual saved registrations. The badge falls back to the starting milestone when its source is unavailable. The aggregation boundary and confirmation behaviour follow v1.
