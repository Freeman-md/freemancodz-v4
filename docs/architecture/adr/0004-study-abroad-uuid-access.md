# ADR-0004 — UUID-only Study Abroad walkthrough access

**ACCEPTED** · v1 · recorded and approved 2026-11-28

Architecture impact is **NEW/REVISED ADR REQUIRED** for the public access and media selection rules in [ADR-0003](0003-prospect-demo-access.md). ARC-003/004/005/006/008/009/015/016 and STD-011/015/018/024 apply.

## Decision

[ADR-0006](0006-study-abroad-media-publishing.md) supersedes this record's versioned-prefix media selection rule. Apply the access and failure-handling rules below.

`/workflows/study-abroad?uuid=<uuid>` grants playback when exactly one Airtable prospect has that UUID v4 in `Prospects.UUID`. Missing, invalid, unmatched and ambiguous UUIDs return the not-found page. The UUID is the sole lookup criterion and a forwarded link grants the same access. Clearing the UUID revokes future page access. Prospect IDs and invite values stay on the server, apart from the invite already present in the visitor's URL. The page is excluded from indexing, analytics, referrers and development request logging.

The page calls `validateInvite` once, then `loadVideo` after a match. The service receives the Airtable and Vercel Blob clients through `composition.ts`. The walkthrough uses a private MP4 and WebVTT under a versioned prefix, starting with the approved `study-abroad/v3/` pair. The clients keep credentials server-side and issue short-lived read URLs. Provider failures render the unavailable state.

Keeping campaign membership as a second check would limit playback to one cohort. The approved UUID-only rule enables every uniquely identified prospect and lets a future booking submission reuse the same lookup. Selecting a known Blob prefix keeps playback independent of campaign settings and means a new cut requires updating that prefix and deploying the page.

## Approval and verification

The owner approved this scope on 2026-11-28 in the project chat: “Call validateInvite once before loadVideo, keep composition.ts for now. Upload the latest video from the video agent and use that as v3. Get rid of the Study Abroad Demo Module Completely. Record the UUID-only access decision and leave booking for later”. This decision covers the new route, the legacy code removal and the authorized private v3 upload. Booking, Git publication and application deployment retain separate scope.

The implementation handoff applies this decision to the service, route and provider wiring. Verify the UUID-only lookup and exact-one result, that rejected links never reach Blob, and that the private v3 MP4 and captions render for a valid link. Distinguish provider failure from a rejected invite. Retain the old assets for a code rollback and keep all issued UUIDs out of diagnostic output.
