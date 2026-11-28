# ADR-0005 — Study Abroad call booking

**ACCEPTED** · v1 · recorded and approved 2026-11-28

Impact is **NEW/REVISED ADR REQUIRED** for the booking write boundary, provider ownership and named module entrypoints. ARC-002/004/005/006/008/009/015/016 and STD-006/011/015/023/024 apply.

## Decision

The Study Abroad page reveals booking when the walkthrough ends. A valid UUID must resolve to exactly one Airtable prospect for every booking action. The browser submits the chosen UTC slot, an attempt ID, and the name, email and optional note entered in the form. It receives availability and booking status. The server retains the prospect record ID, provider responses and the prospect's saved contact details.

Study Abroad owns the schedule and booking sequence. Google Calendar provides availability, hosts the busy event and sends the guest's Meet invitation after the linked call is saved in Airtable. Calendar availability and event creation are separate operations, so simultaneous submissions can overlap. The owner chose the live recheck and stable attempt IDs for retries. Airtable is the booking record. The feature adds no database schema or worker.

The Calendar client owns OAuth and provider requests. Its availability service applies the supplied schedule. The Study Abroad repository owns Airtable field mapping and read-back. `composition.ts` constructs and injects dependencies. Study Abroad, Contact, Notification and Portfolio use named, server-only module barrels for assembly. App code and process entrypoints obtain configured services from composition, with the existing public Portfolio labels and seed error remaining available through its named barrel.

## Approval and verification

On 2026-11-28 the owner submitted “PLEASE IMPLEMENT THIS PLAN” with the full _Study Abroad call booking_ proposal, including ADR-0005, manual contact entry, a Calendar recheck and its overlap trade-off. This is the reviewed v1 scope for the page, provider wiring, Airtable table and module barrels. Production rollout and a live guest invitation require a verified target and an owner-authorised test recipient.

Verify the boundary with the architecture check. Verify provider recovery and availability with controlled dependencies and run desktop and mobile booking through the staged production build. Verify Calendar write access, Meet readiness and guest delivery before live handoff. [UUID access decision](0004-study-abroad-uuid-access.md)
