# Freeman Madudili

**Good software makes the next step clear.**

I’m Freeman Madudili, a software engineer. I build intuitive interfaces and reliable workflows that simplify your business operations, using AI where it helps. I turn unclear requirements into practical decisions, build interfaces people can use with confidence, and make handoffs reliable.

[Visit the live portfolio](https://freemanmadudili.com/)

- [Selected work](#selected-work) · [Services](#services) · [Experience and testimonials](#experience-and-testimonials)
- [Core features](#core-features) · [Run it locally](#run-it-locally)

## Selected work

| Project                                                                                             | What it does                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [JPScents](https://freemanmadudili.com/work/jpscents)                                               | A fragrance storefront that lets shoppers browse and check stock before arranging payment and delivery on WhatsApp.<br>[Live site](https://jpscents.shop/) · [GitHub](https://github.com/JPScents/JPScents) |
| [Debby Art & Prints](https://freemanmadudili.com/work/debby-arts)                                   | An artwork and print services website that helps visitors explore the work and put together a custom request.<br>[GitHub](https://github.com/DebbyArts/debbyarts)                                           |
| [Pay4Me / WithRadius](https://freemanmadudili.com/work/pay4me-withradius)                           | An international payments experience for students paying to study abroad.<br>[Live site](https://withradius.com/)                                                                                           |
| [Email PA](https://freemanmadudili.com/work/email-pa)                                               | A scheduled workflow that turns Outlook job application emails into Airtable updates and a Telegram summary.<br>[GitHub](https://github.com/Freeman-md/email-pa)                                            |
| [Across the Horizon](https://freemanmadudili.com/work/across-the-horizon)                           | A study-abroad website rebuilt in Laravel with book purchases, paid consultations, and a blog.<br>[Live site](https://acrossthehorizon.net/)                                                                |
| [Interface Studies](https://freemanmadudili.com/work/interface-studies)                             | Three interactive frontend studies on navigating an inbox, booking a meeting, and acting on a search result.<br>[GitHub](https://github.com/Freeman-md/ui-builds)                                           |
| [Email Sequencer](https://freemanmadudili.com/work/email-sequencer)                                 | A dashboard for preparing, reviewing, and sending outreach through Gmail using an Airtable queue.<br>[GitHub](https://github.com/Freeman-md/email-sequencer)                                                |
| [Self-Healing Backend Ops](https://freemanmadudili.com/work/self-healing-backend-operations-system) | An MSc research testbed comparing rule-based and AI-assisted backend recovery under the same safety controls.<br>[GitHub](https://github.com/Freeman-md/self-healing-backend-ops)                           |

## Services

**Product development.** Turn a rough idea into a web app, mobile app, or e-commerce product people can use. [Email me about product development](mailto:freemanmadudili@gmail.com?subject=Product%20development%20enquiry&body=Hi%20Freeman%2C%0D%0A%0D%0AWhat%20I%27m%20building%3A%20%0D%0AWho%20it%27s%20for%3A%20%0D%0AWhat%20I%20need%20help%20with%3A%20)

**Automation + AI.** Make repetitive work easier to hand off, track, and complete through intake routing, workflow automation, and AI-assisted triage. [Email me about automation](mailto:freemanmadudili@gmail.com?subject=Automation%20and%20AI%20enquiry&body=Hi%20Freeman%2C%0D%0A%0D%0AHow%20the%20work%20happens%20today%3A%20%0D%0AWhere%20it%20gets%20stuck%3A%20%0D%0AWhat%20a%20better%20handoff%20looks%20like%3A%20)

## Experience and testimonials

[Experience](https://freemanmadudili.com/#experience) · [Testimonials](https://freemanmadudili.com/#testimonials)

## Core features

Next.js builds the public pages from published PostgreSQL records. Contact opens the visitor’s email client. The standalone Contact service retains persistence and Resend notifications.

- [Integrations](docs/integrations.md) covers provider configuration, deployment, and verification.

<a name="local-development"></a>

## Run it locally

Use Node.js 22.13 or newer in the 22.x series, npm, a running Docker-compatible engine, and the Supabase CLI. The checked-in [Supabase config](supabase/config.toml) sets the local PostgreSQL address to `127.0.0.1:54332`. Home, Work and toolkit signup use PostgreSQL through Prisma, so `supabase db start` is enough for those flows.

### Daily start

```sh
supabase db start
npm run dev
```

Open [localhost:3000](http://localhost:3000).

### First run

Use the root `.env` for local settings. Sync the entries, fill them in privately, then check the file. Use `local-seed` to check the database identity fields before seeding.

```sh
npm ci
npm run env:sync -- local
npm run env:check -- local
npm run env:check -- local-seed
supabase db start
npm run prisma:migrate
npm run portfolio:seed:local
npm run portfolio:seed:local -- --apply
npm run dev
```

The first seed command previews the changes. On an existing database, confirm the target and review pending migrations before applying them. See the [operations guide](docs/portfolio-content-system.md) for schema changes, seeding and recovery.

### Environment checks

[`.env.example`](.env.example) defines variable names and the profiles that require them. `env:sync` appends blank entries and preserves existing values. `env:check` reports missing and empty names without writing. Run `npm run env:check` to check both `.env` and `.env.production.local`, or name a profile to check its default file. `development` and `dev` select `local`. `prod` selects `production`. Optional file arguments can select another file for the same profile.

| Profile          | When to use it                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `local`          | Root `.env` for the local site. Set `RATE_LIMIT_HMAC_SECRET` to exercise toolkit signup.                                        |
| `local-seed`     | Root `.env` when seeding local portfolio data.                                                                                  |
| `preview`        | Check `.env.preview.local`, including sandbox booking settings. Vercel Preview settings supply the actual deployment values.    |
| `production`     | Check a standalone Production runtime file if you maintain one. Vercel Production settings supply the actual deployment values. |
| `production-ops` | Check `.env.production.local` for guarded migration and seed commands in a separate operator checkout.                          |

Run `npm run env:sync -- preview` to create or update `.env.preview.local` for local comparison. Run `npm run env:sync -- production-ops` for `.env.production.local` in the operator checkout. Keep the local database settings and test `GOOGLE_CALENDAR_ID` together in `.env`. Next.js can load overrides from `.env.local` and `.env.development.local` independently of Prisma and the seed loader.

When adding a variable, put it in `.env.example`. For a scoped requirement, add an inline comment such as `# @env required=local,preview optional=production`. A plain entry is optional for runtime profiles. These checks inspect values in the selected file for presence only. Verify database targets separately before writes.

### If startup fails

- If the CLI reports a config error, check the field it names in `supabase/config.toml`. This project uses `enable_signup` for email and SMS auth settings.
- If the CLI says the database is already running, check `docker ps -a --filter name=supabase_db_freemancodz-v4`. If that project container is `Exited`, resume its existing data volume with `docker start supabase_db_freemancodz-v4`.
- If Home shows “Something went wrong”, check PostgreSQL first, then the Prisma migration and seed status. Exported variables take precedence. Next.js can also read overrides from `.env.local`, while the local Prisma and seed commands use `.env`.
- If typechecking after a branch switch points to a deleted route under `.next/dev/types`, move the stale generated file outside the checkout and rerun the check. Next.js generates types for the current routes when the dev server starts.

See [Integrations](docs/integrations.md) for provider-backed flows such as paid booking.

### Verification

Follow the disposable database and browser prerequisites in the [verification contract](docs/engineering/VERIFICATION_CONTRACT.md).

```sh
npm run verify
npm run verify:acceptance
npm run verify:evidence -- quality /outside/quality.json
npm run verify:evidence -- acceptance /outside/acceptance.json
```

Use the actual report paths returned by the verification commands. Quality includes migration replay, Contact and portfolio database tests, and an unmodified-source production build. Browser acceptance exercises the portfolio, Contact link, experience dialogs and retired endpoints in Chromium and WebKit. [Retirement notes](docs/assistant-retirement.md) describe the forward migration and the separate hosted rollout decision.
