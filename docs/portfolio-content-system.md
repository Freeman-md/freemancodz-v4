# Portfolio data and release procedure

Home, Work, every published project page, its metadata, and the sitemap are built from PostgreSQL. Server Components call `publicPortfolioService` for ordering and featured selection. The repository alone reads portfolio records with Prisma. Published pages use the built content until the next successful deployment. The project and service keys are permanent because they identify URLs, case studies and relationships.

## Edit and seed

| File in `prisma/seed-data`  | Editable records                                                            |
| --------------------------- | --------------------------------------------------------------------------- |
| `profile.json`              | Name, headline, intro and philosophy                                        |
| `projects.json`             | Covers, links, featured excerpts and ordered service keys                   |
| `project-case-studies.json` | Story, features, technologies, evidence and optional Before and After clips |
| `experience.json`           | Timeline stops                                                              |
| `services.json`             | Offers and examples                                                         |

Use a checked-in image under `public/images` for each project cover. Both clip URLs must be present to display a comparison. Each can be an HTTPS URL without credentials or an MP4 or WebM under `public/videos`.

| Environment | Dry run                             | Apply                                          |
| ----------- | ----------------------------------- | ---------------------------------------------- |
| Development | `npm run portfolio:seed:local`      | `npm run portfolio:seed:local -- --apply`      |
| Preview     | `npm run portfolio:seed:preview`    | `npm run portfolio:seed:preview -- --apply`    |
| Production  | `npm run portfolio:seed:production` | `npm run portfolio:seed:production -- --apply` |

The development command loads `.env`. The Preview command loads the ignored `.env.preview.local` and can run from the same checkout. The production command loads `.env.production.local`. In each file, set `DATABASE_URL`, `PORTFOLIO_SEED_ENVIRONMENT` (`development`, `preview` or `production` to match the command), `PORTFOLIO_SEED_DATABASE` (the expected `host:port/database`), and `PORTFOLIO_SEED_USER` (the expected connection username). Use one host with an explicit port in the connection URL and expected database identity. Leave the host, username and database name unescaped and percent-encode the password. For a pooler, include any project suffix in the username. Enter the expected values from the intended database settings. A conflicting inherited `DATABASE_URL` causes the command to fail before connecting. The commands report the environment label, changed record keys and totals.

Apply recalculates the plan in a transaction. Omitted rows and service links stay in place. A retained link can block a requested position, so include every link being moved when reordering. A failed batch leaves the previous data intact. Keep seed writes separate from builds and migrations. To publish an edit, preview and apply the seed, then rebuild and deploy with access to the seeded database. The old deployment continues to show its built content until the new one succeeds.

## Migration and deployment

For a new empty database, apply the Prisma migration history, then preview and apply the seed for that target. A seed previews by default. Build and deploy with access to the seeded database. Verify Home, Work, a case study, the sitemap, a missing slug and Contact.

Existing installations need the forward assistant-retirement migration as well as the revised seed. Removing a seed entry alone does not delete a published database record. Follow the [retirement notes](assistant-retirement.md) before planning a hosted rollout, including target verification and a recoverable backup. This local implementation does not apply hosted migrations.

Portfolio builds can read databases awaiting the retirement migration. Public reads hide the retired assistant case study and omit the old featured-project questions from the content they return.

Set `PORTFOLIO_SEED_ENVIRONMENT=preview` in the local operator file `.env.preview.local`. The Vercel Preview runtime continues to use `PORTFOLIO_SEED_ENVIRONMENT=development` and its own hosted database settings. Use the same verified Preview database for both. For an approved production migration, use `npm run prisma:migrate:production`. The migration and seed commands verify their production target before connecting. The public pages use database access during the build.

For the services launch, [PR #44](https://github.com/Freeman-md/freemancodz-v4/pull/44) applied the signup-table migration in production, deferred the legacy assistant-retirement migration and cleared the temporary build flag. [ADR-0013](architecture/adr/0013-one-time-toolkit-production-migration.md) records that one-time procedure and its verified target checks. Use the approved operator-run process for future migrations.

After hosted booking verification and quality checks pass, merging the release PR into `main` triggers the existing Vercel production deployment. Check the deployed revision, the two homepage offer links, registration confirmation and booking availability. Keep the existing Stripe webhook pointed at the production domain. If an assessment Checkout has already started, reconcile its payment and invitation before switching the domain back to a release that handles only Shopping Assistant Checkouts.

If disposable local data can be discarded, confirm the database is local before running Prisma reset and then reapplying the seed. If data must be kept, inspect migration status and preserve a backup before resolving migration failures.
