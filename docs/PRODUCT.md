# Freeman Madudili Portfolio

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary audience is prospective clients evaluating Freeman as an engineering partner. They need to understand what he does, see relevant work, identify how it relates to their own customer journey or operational problem, and take an appropriate next step.

Freeman maintains the portfolio content and media through the repository’s publishing workflow.

## Product Purpose

Help prospective clients understand Freeman's engineering work and decide whether it is relevant to their needs. Success means a visitor can connect their problem to credible evidence of his work and move naturally into an enquiry, toolkit signup, or booked assessment.

## Positioning

Freeman builds customer-facing products and the operational workflows behind them. The portfolio connects these two parts of the work through real projects, his engineering approach, and concrete examples of intelligent workflows.

## Operating Context

- Home introduces Freeman’s work, approach, services, and experience. Work offers a browsable catalogue and individual case studies. The Contact action opens the visitor’s email client.
- Services explains intelligent workflows through an outreach example and shows related use cases. It leads to the free toolkit and the paid assessment.
- Invited Study Abroad prospects use a private walkthrough and booking flow. [Study Abroad booking decision](architecture/adr/0005-study-abroad-call-booking.md)
- Paper Design is Freeman's preferred design workspace. Coordinate new design work through the agreed project workflow.

## Capabilities and Constraints

- The **free Intelligent Outreach System** is a toolkit for finding, qualifying, and following up with prospects. The current form saves the visitor’s email privately and confirms registration on screen. Toolkit delivery follows its separate release decision. [Toolkit signup decision](architecture/adr/0010-private-outreach-toolkit-registrations.md)
- The **£100 Personalised Workflow Assessment** is a session of up to 60 minutes. It delivers three prioritised workflow opportunities and an implementation toolkit for each. Visitors choose a time, pay through Stripe Checkout, and receive a Google Calendar invitation with Meet after fulfilment. [Paid assessment decision](architecture/adr/0012-paid-workflow-assessment.md)
- Published PostgreSQL records serve the portfolio. Freeman edits checked-in content and publishes it through the verified Prisma seed workflow. [Portfolio publishing](portfolio-content-system.md)
- Prefer the smallest coherent implementation and preserve the approved scope of each offer. The [retirement record](assistant-retirement.md) documents the former assistant and its stored data.

## Brand Commitments

The public identity is Freeman Madudili, with Freemancodz logo assets already present in the repository. Preserve factual copy, personal identity, and existing assets during scoped refinements unless Freeman approves a change.

Keep the portfolio clear and specific. Factual claims about projects, results, and testimonials need actual evidence. Service commitments follow the approved decisions.

## Evidence on Hand

- The published Work catalogue includes JPScents, Debby Art & Prints, Pay4Me / WithRadius, Email PA, Across the Horizon, Interface Studies, Email Sequencer, and Self-Healing Backend Ops. [Project seed records](../prisma/seed-data/projects.json)
- The seed data and published records provide the profile, experience, and project evidence. [Portfolio content sources](portfolio-content-system.md)
- Existing logo, project, and personal images are under [public images](../public/images).

## Product Principles

1. Make Freeman's work and its relevance understandable to prospective clients.
2. Connect claims to real project evidence.
3. Give visitors a clear next step that matches their intent.
4. Simplify incrementally and preserve useful content and working behaviour.
5. Keep ownership clear and publish portfolio content through the maintained workflow.
