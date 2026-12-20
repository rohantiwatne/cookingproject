# RasoiGo

**Your home. Your kitchen. Your cook.**

RasoiGo is a Pune-focused home-cook booking marketplace foundation. Customers provide groceries; professional cooks prepare meals in the customer's home. This is not a food delivery service.

RasoiGo includes phone-and-OTP registration/sign-in for customers and cooks, profile and address management, and a booking flow for one-time or recurring cooking visits. Customers choose a start time and party size, then select an available cook or request automatic assignment. Cooks can submit applications and sign in to a protected portal after approval; administrators review applications through a phone-allowlisted portal. Email/password sign-in remains temporarily available for existing accounts. The local database intentionally has no cook profiles seeded, so customer bookings require an approved cook application. Payments, booking cancellation, and mobile apps are not implemented yet.

## Windows prerequisites

Install Windows 10/11, Git for Windows, Node.js 20.9+ (Node 22 LTS recommended), pnpm through Corepack, and Docker Desktop with WSL 2/Linux containers enabled. A Vercel/AWS account and production credentials are not needed.

## Exact local setup

In PowerShell, from the cloned repository:

```powershell
corepack enable
corepack prepare pnpm@10.34.3 --activate
pnpm deps:install
Copy-Item .env.example .env.local
Copy-Item supabase/functions/.env.example supabase/functions/.env
# Set the local Send SMS Hook secret in both Supabase CLI and function env.
pnpm supabase:start
pnpm db:status
```

Copy the local API URL and anon key shown by Supabase CLI into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep `.env.local` private and untracked. Use only local Supabase values; no production cloud credentials are needed.

Supabase Auth generates and verifies OTPs. Its Send SMS Hook verifies signed webhook requests and passes the Auth-generated code to the server-side Fast2SMS Edge Function, which sends it using an approved WhatsApp authentication template. Copy the full `SEND_SMS_HOOK_SECRET` into the PowerShell environment before starting Supabase. For real delivery, configure `FAST2SMS_API_KEY`, `FAST2SMS_WHATSAPP_PHONE_NUMBER_ID`, `FAST2SMS_WHATSAPP_TEMPLATE_NAME`, and `FAST2SMS_WHATSAPP_TEMPLATE_LANGUAGE` in `supabase/functions/.env`. Keep local env files untracked. For local tests, `+919876500001` uses the fixed code `123456` and does not send a WhatsApp message. Run `pnpm exec supabase functions serve send_sms --no-verify-jwt` in a separate terminal when testing real delivery. See [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md) for setup and deployment steps.

The customer address form can use browser location permission and Google Maps Geocoding to suggest address details. To enable it, enable the Geocoding API in Google Cloud and set `GOOGLE_MAPS_API_KEY` in `.env.local`. Keep this key server-only (never prefix it with `NEXT_PUBLIC_`), restrict it to the Geocoding API, and set usage quotas; Google Maps billing may apply. Coordinates are sent to Google only after the customer selects **Use current location**. The customer reviews and edits the suggestion before saving.

The booking form offers North Indian, South Indian, Maharashtrian, Gujarati, Punjabi, Bengali, and Other cuisines. One-time bookings use a date and start time; recurring bookings use weekdays and a start time (India Standard Time), with duration derived from party size. Only active cook profiles covering the selected PIN code and complete time window are eligible. Auto-assignment picks the eligible cook with the fewest confirmed bookings, then uses a stable ID tie-break. Cook applicants remain pending until an administrator reviews their profile; approved cooks can see confirmed orders, addresses, service times, and a live timer in `/cook`.

For admin access, configure `ADMIN_PHONES` as a comma-separated E.164 phone allowlist and set the server-only local `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`. Phone OTP is sent only to allowlisted numbers. `ADMIN_EMAILS` remains a temporary sign-in fallback for existing admins. See [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md) for account provisioning and local setup.

The customer-facing food catalogue is at `/menu`. Its source of truth is `docs/rasoigo-food-catalogue-pune.json`; meal categories, subcategories, canonical dishes, and optional extras are seeded locally. If you edit the source JSON, regenerate the idempotent SQL seed with `pnpm catalogue:seed:generate`, then use `pnpm db:reset` to reload the local database. Catalogue records are readable to visitors, while writes are limited to the trusted service role. Customers can select dishes individually; this catalogue does not define packages or prices.

For production WhatsApp OTP delivery, deploy `send_sms` to Supabase and configure the Auth Send SMS Hook, Fast2SMS WABA phone-number ID, and an approved authentication template. Remove local fixed test OTPs before pushing any Supabase config. Review the opt-in, CAPTCHA, rate-limit, and production setup requirements in [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md).

Then initialize the local database and start the web app:

```powershell
pnpm db:reset
pnpm dev
```

- Website: http://localhost:3000
- Supabase Studio: http://127.0.0.1:54323
- Supabase API: http://127.0.0.1:54321
- PostgreSQL: `127.0.0.1:54322`
- Local email capture (Inbucket): http://127.0.0.1:54324

For daily work, start Docker Desktop, run `pnpm supabase:start`, then `pnpm dev`. Stop local Supabase with `pnpm supabase:stop`.

## Scripts

| Command                                        | Purpose                                                      |
| ---------------------------------------------- | ------------------------------------------------------------ |
| `pnpm deps:install`                            | Install dependencies from the committed lockfile             |
| `pnpm dev`                                     | Start Next.js development server                             |
| `pnpm supabase:start` / `pnpm supabase:stop`   | Start/stop local Supabase services                           |
| `pnpm db:status`                               | Show local URLs and generated keys                           |
| `pnpm db:migrate`                              | Apply pending local migrations                               |
| `pnpm db:reset`                                | Destructively recreate local DB, apply migrations, load seed |
| `pnpm db:seed`                                 | Same full local reset-and-seed operation as `db:reset`       |
| `pnpm catalogue:seed:generate`                 | Generate the catalogue seed SQL from its JSON source         |
| `pnpm lint` / `pnpm typecheck`                 | ESLint and strict TypeScript checks                          |
| `pnpm test` / `pnpm test:db` / `pnpm test:e2e` | Unit / database / Playwright E2E tests                       |
| `pnpm build`                                   | Create a production build for validation                     |

More detailed setup and common fixes: [`docs/LOCAL_SETUP.md`](./docs/LOCAL_SETUP.md). Database and migration conventions: [`docs/DATABASE.md`](./docs/DATABASE.md). Architecture: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md). Future deployment options: [`docs/CLOUD_MIGRATION.md`](./docs/CLOUD_MIGRATION.md). Prioritized application gaps: [`docs/IMPLEMENTATION_BACKLOG.md`](./docs/IMPLEMENTATION_BACKLOG.md).

## Repository structure

```text
src/
  app/                 App Router marketing pages, portal shells, APIs
  components/          Shared site and portal UI
  features/            Reserved for feature-level workflows
  hooks/               Shared client hooks
  lib/
    database/          Supabase/Postgres repositories
    services/          Business-service boundary
    supabase/          Local-configured SSR/browser clients
    validation/        Zod environment and domain schemas
  types/               Shared and generated database types
supabase/
  migrations/          Versioned PostgreSQL and Storage policies
  catalogue/           Generated catalogue SQL seed
  seed.sql             Local-only example data
  config.toml          Supabase CLI local service setup
  tests/               Reserved for database tests
 tests/
  unit/                 Vitest
  e2e/                  Playwright
 docs/                  Architecture, setup, database, migration
 .github/workflows/     CI checks; no deployment workflow
```

## Cloud portability

The app uses environment-based Supabase configuration and keeps persistence behind a database layer. Future hosting can use a Node-compatible service, managed PostgreSQL, Supabase or an S3-compatible storage adapter, and a separate background-job provider. No cloud deployment resources or infrastructure are created in this phase. See [`docs/CLOUD_MIGRATION.md`](./docs/CLOUD_MIGRATION.md).
