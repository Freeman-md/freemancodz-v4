# ADR-0007 — Shared service layout and walkthrough booking

**ACCEPTED** · v1 · recorded and approved 2026-12-09

Origin: M2 v2, [PR #39](https://github.com/Freeman-md/freemancodz-v4/pull/39).  
Impact: **NEW/REVISED ADR REQUIRED** for service framing and the shared Calendar and public booking boundaries. ARC-002/003/004/005/006/007/008/009/011/012/014/015/016 and STD-013/014/021/023/024 apply.

## Problem and evidence

The original Shopping Assistant draft reused navigation but defined its own page hierarchy, spacing and type. A shared booking panel and Calendar availability service already existed. Study Abroad contained reservation and invitation logic alongside its UUID and Airtable responsibilities. Reusing that entire service for general visitors would take public enquiries through a private prospect boundary.

## Decision

- Service routes use an inherited portfolio service frame, shared intro and tokens. Navigation clearance is 48 px on desktop and 32 px on mobile and short landscape. Keep route styling focused on its content. An architecture check guards against homepage-private imports and a second shell. Browser checks verify rendered alignment and clearance.
- A server-only walkthrough booking module owns common Calendar availability, reservations, read-back and guest invitations. The shared UI owns the player-to-booking reveal and slot/details/confirmation flow. Shopping Assistant offers the same booking path after the video or through the transcript, including when the clip is unavailable.
- Study Abroad retains invite validation for every action, its event identity, the existing optional note, Airtable ownership, save-before-invite order and safe compensation. The public Shopping Assistant collects name and email and uses Google Calendar as the booking record. It uses the same configured schedule and creates a private event with submitted contact details for organiser recovery.
- Public booking validates the exact request, requires a matching trusted origin and uses one trusted Vercel IP signal. Existing rate-limit storage and server-only HMAC guard availability (20 per 10 minutes per IP) and submissions (5 per 15 minutes per IP). Cap new insert attempts at 2 per day per normalised recipient and 4 per hour globally. Recovery of the same accepted attempt remains inside the IP limit. Bind that attempt to its name, email and selected UTC time with a stable event ID and private proof. Verify uncertain outcomes and keep the visitor informed when invitation is pending.
- Public demo media lives in `freemancodz-v4-public-media` at `shopping-assistant/current/` with fixed MP4, poster and WebVTT paths. Use a separate public store and stable HTTPS playback URLs. Study Abroad continues to use the private signed paths and credential under ADR-0006.

The alternative was to keep an email handoff or add a second calendar booking stack. The shared flow matches both journeys with less duplicated execution. Public entry accepts guest addresses without an account or verification step, bounded by the server-side controls above. FreeBusy and event creation are separate calls. Distinct attempts can overlap in that interval, as in ADR-0005. Use the existing rate-limit table and Calendar records. No schema migration is required.

Retain the existing Study Abroad booking IDs and published invite behaviour for compatibility. Roll back the application through its existing deployment controls and restore public media from the previous matching asset set. Existing Calendar and Airtable records persist and can be checked by the organiser.

## Approval and propagation

Owner decision: **APPROVE v1**, evidenced by [M2 v2 decision](thread://01a22132-2855-7603-8e53-b294af33747f?hostId=local), proposal turn `01a25baa-f25a-70c1-9c2b-ef2aeae7231b`, owner approval turn `01a25bc3-74ce-7a10-ba83-85bfcf5c7ecc`. The owner submitted the full proposed scope with “PLEASE IMPLEMENT THIS PLAN” on 2026-12-09. The verified decision and the scoped safeguards above are for M2 v2. The feature-design recheck passed after the public guard, recovery and media decisions were specified.

Propagate through the ADR registry, affected architecture and coding standards, AGENTS, integration guide, frozen M2 v2 and the source and browser checks. Verify layout, both booking flows, public boundary failures and the exact hosted candidate under AC1–AC5. Request a separate authorised guest before the live provider test. The owner decides merge and release.

Execution acknowledgement and current implementation, verification and enforcement evidence belong to [PR #39](https://github.com/Freeman-md/freemancodz-v4/pull/39).  
Related decisions: [ADR-0005](0005-study-abroad-call-booking.md) remains authoritative for invite and Airtable behaviour and supplies the Calendar consistency trade-off. [ADR-0006](0006-study-abroad-media-publishing.md) remains authoritative for private Study Abroad media.
