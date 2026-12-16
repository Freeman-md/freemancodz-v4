# ADR-0014 — Local assessment sandbox ingress

**ACCEPTED** · v1 · recorded and approved 2026-12-16

## Problem and evidence

The assessment form requires a Vercel runtime, a same-origin HTTPS request and a Vercel-provided client IP. An HTTPS tunnel supplies TLS but does not supply trusted Vercel ingress. The current [assessment decision](0012-paid-workflow-assessment.md) retains the ingress boundary in [ADR-0007](0007-shared-service-layout-and-walkthrough-booking.md). The owner requested a local booking through the real form, Stripe sandbox and test Calendar.

## Decision

- Allow the assessment booking page and its availability, checkout and receipt actions to use one explicit development-only setting, `LOCAL_ASSESSMENT_ORIGIN`. Accept only an exact `https://127.0.0.1:<port>` origin with a matching request `Host` and `Origin`, outside Vercel, with a valid test-mode Stripe configuration. Run Next development HTTPS bound to `127.0.0.1`; verify the listener before opening the form. Use the fixed loopback address for the existing rate limits and derive the Stripe return URL from the configured origin. Ignore forwarded headers in this mode.
- For the real-provider test, verify the effective database target is the existing local Supabase instance, confirm that the configured Calendar is Shopping Assistant Preview, and forward Stripe sandbox events to the existing signature-verified webhook with Stripe CLI. Supply the listener signing secret privately to the development process. Use synthetic guest details or an explicitly controlled inbox.
- Keep the hosted Vercel ingress path and the existing Stripe webhook, assessment price, booking logic and Calendar selection. No new public tunnel, dependencies, hosted settings, database migrations or payment flow. Disabling the local setting closes the assessment form outside Vercel.

Local HTTPS exercises the browser origin and Stripe return. Stripe CLI exercises signed application webhook handling. Public webhook reachability and Vercel forwarding are outside this local test. A Vercel Preview can exercise the existing hosted boundary with separate deployment and target authorisation. A tunnel would require trusting and restricting an additional public ingress for the local form.

Verify local opt-in, exact origin and host matching, rejection of missing input and forwarded-header substitutes, exclusion from hosted and production runtimes, test-only Stripe mode, payment at 10,000 GBP pence, signed event processing, one Meet-enabled event and visitor-visible confirmation. Run the canonical checks and record any unverified provider or delivery evidence.

## Approval and dependent work

Impact is **NEW/REVISED ADR REQUIRED** under ARC-009/011/015/016 and STD-018/021/024. This decision extends [ADR-0012](0012-paid-workflow-assessment.md) only for the local transport boundary of the assessment page and actions. The reviewed v1 proposal SHA-256 was `9b88459bc598c8b09667ecd41820f3f5ed6ce0fec83ee596b9b684419863086a`.

On 2026-12-16, Freeman approved this exact scope in Orchestrator | Agent (thread `01a278e0-b7af-74f2-94ac-8c496cbdf375`): “I approve ADR-0014 v1. Local is using local Supabase and the Shopping Assistant Preview calendar. Tell Dev to go ahead with the £100 test, thanks.”

Dev | Agent acknowledged the v1 handoff on 2026-12-16. Implementation and local provider verification may proceed for the assessment page and actions using the confirmed local Supabase and test Calendar. The branch review must check the runtime and request guards, canonical quality and acceptance evidence, and the separate real-provider booking result. ADR-0012’s hosted Calendar binding verification still applies. Merge, release and hosted changes require separate authorisation.
