# Local development

Use Node.js 22.13 or newer in the 22.x series, npm, a running Docker-compatible engine, and the Supabase CLI. The checked-in [Supabase config](../supabase/config.toml) sets the local PostgreSQL address to `127.0.0.1:54332`. Home, Work and toolkit signup use PostgreSQL through Prisma, so `supabase db start` is enough for those flows.

## Daily start

```sh
supabase db start
npm run dev
```

Open [localhost:3000](http://localhost:3000). The dev command clears inherited Google Calendar variables for this process so Next.js can load the project settings.

## First run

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

The first seed command previews the changes. On an existing database, confirm the target and review pending migrations before applying them. See the [operations guide](portfolio-content-system.md) for schema changes, seeding and recovery.

## Environment checks

[`.env.example`](../.env.example) defines variable names and the profiles that require them. `env:sync` appends blank entries and preserves existing values. `env:check` reports missing and empty names without writing. Run `npm run env:check` to check both `.env` and `.env.production.local`, or name a profile to check its default file. `development` and `dev` select `local`. `prod` selects `production`. Optional file arguments can select another file for the same profile.

| Profile          | When to use it                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `local`          | Root `.env` for the local site. Set `RATE_LIMIT_HMAC_SECRET` to exercise toolkit signup.                                        |
| `local-seed`     | Root `.env` when seeding local portfolio data.                                                                                  |
| `preview`        | Check `.env.preview.local`, including sandbox booking settings. Vercel Preview settings supply the actual deployment values.    |
| `production`     | Check a standalone Production runtime file if you maintain one. Vercel Production settings supply the actual deployment values. |
| `production-ops` | Check `.env.production.local` for guarded migration and seed commands in a separate operator checkout.                          |

Run `npm run env:sync -- preview` to create or update `.env.preview.local` for local comparison. Run `npm run env:sync -- production-ops` for `.env.production.local` in the operator checkout. Keep the local database settings and test `GOOGLE_CALENDAR_ID` together in `.env`. Next.js can load overrides from `.env.local` and `.env.development.local` independently of Prisma and the seed loader.

When adding a variable, put it in `.env.example`. For a scoped requirement, add an inline comment such as `# @env required=local,preview optional=production`. A plain entry is optional for runtime profiles. These checks inspect values in the selected file for presence only. Verify database targets separately before writes.

## If startup fails

- If the CLI reports a config error, check the field it names in `supabase/config.toml`. This project uses `enable_signup` for email and SMS auth settings.
- If the CLI says the database is already running, check `docker ps -a --filter name=supabase_db_freemancodz-v4`. If that project container is `Exited`, resume its existing data volume with `docker start supabase_db_freemancodz-v4`.
- If Home shows “Something went wrong”, check PostgreSQL first, then the Prisma migration and seed status. Exported variables take precedence. Next.js can also read overrides from `.env.local`, while the local Prisma and seed commands use `.env`.
- If typechecking after a branch switch points to a deleted route under `.next/dev/types`, move the stale generated file outside the checkout and rerun the check. Next.js generates types for the current routes when the dev server starts.

See [Integrations](integrations.md) for provider-backed flows such as paid booking. Use the [verification contract](engineering/VERIFICATION_CONTRACT.md) for the quality and browser commands, their prerequisites, and report validation.
