# ADR-0003 — Prospect demo access

**SUPERSEDED** by [ADR-0004](0004-study-abroad-uuid-access.md) for the replacement route · v1 originally accepted 2026-11-27

Architecture impact is `NEW/REVISED ADR REQUIRED` for ARC-003/005/006/009/011/015/016 and STD-011/015/018/024. The demo introduces a server-side trust boundary from a public URL to Airtable and a private media delivery boundary through Vercel Blob. D1 and D2 remain authoritative.

## Decision

The existing Next.js site owns `/demo/study-abroad/<invite>`. A random invite is issued for an Airtable prospect and can be forwarded. The site accepts the link only when exactly one prospect in the study-abroad campaign matches. Invalid or ambiguous links show an unavailable-link page without a player. Prospect names, email addresses and record details stay server-side. Invite paths are excluded from analytics and referrers.

Cold Outreach Pipeline v2 owns the relationship from `Prospects.Demo Invite` to the campaign. `Campaigns.Published Demo Version` names the approved version. Vercel Blob owns the versioned MP4 and WebVTT pair in the existing private portfolio store. On a valid visit the site reads the published version and supplies short-lived URLs scoped to those two files. Opening an existing invite after publishing a replacement resolves the new version. Publishing and rolling back each change one campaign field.

The route is a thin server adapter. The demo module owns validation and media selection. Infrastructure owns the Airtable Web API client, the Vercel Blob signer and the central server configuration. The composition root assembles them. Existing Next.js access, dependency and logging rules apply. Airtable credentials are read-only at runtime. Hosted test records are synthetic and marked `Do Not Contact`.

## Trade-offs and verification

A repository asset couples replacement to a deployment and ordinarily has a public URL. The private store permits independent media publishing and time-limited reads. Using the existing Airtable records avoids a second source of truth. An Airtable or signing outage makes the page temporarily unavailable. A forwarded invite grants the holder playback access and identifies the originating record.

Verify input and exact-one matching, wrong campaign and duplicate rejection, current-version selection, signed playback and captions on two test prospects, and invalid-link behavior without media access. Preview testing requires a server-side read credential for the base and access to the connected private store. The app emits redacted failures and keeps provider responses and credentials outside the page. Roll back media via the campaign's version field and disable a test invite by clearing its field.

## Owner decision and scope

The reviewed version is the study-abroad demo proposal in the [project chat](thread://01a21ca8-5aaf-7cc2-8daf-6e578aea8da3?hostId=local), scoped to the approved storage and invite-page steps. On 2026-11-27 the owner confirmed “Yeah, forwarding is fine” and requested private Vercel Blob setup. After that setup and playback check, the owner directed “Now let’s build the demo page on my site and test it with two Airtable prospect links. Both should play the current video, and an invalid link should show no player.”

The affected work is the demo page, the Airtable fields and test records, and the corresponding verification. The execution handoff is acknowledged in this chat. Outreach skill and booking are deferred by the owner. Git publication and production release retain their separate authorization requirements.
