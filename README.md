# RasoiGo

**Your home. Your kitchen. Your cook.**

RasoiGo is a Pune-focused home-cook booking marketplace foundation. Customers provide groceries; professional cooks prepare meals in the customer's home. This is not a food delivery service.

Phase 1 establishes the responsive website, local-first development environment, Supabase/PostgreSQL migrations and seed data, and CI checks. Customer email/password registration and sign-in are available when local Supabase is running; customer portal routes require a signed-in customer and include sign-out. Customers can update their profile name and manage saved addresses. Email changes and booking/recurring service, cook assignment, payments, and mobile apps are not implemented yet.

## Windows prerequisites

Install Windows 10/11, Git for Windows, Node.js 20.9+ (Node 22 LTS recommended), pnpm through Corepack, and Docker Desktop with WSL 2/Linux containers enabled. A Vercel/AWS account and production credentials are not needed.

## Exact local setup

In PowerShell, from the cloned repository:

```powershell
corepack enable
corepack prepare pnpm@10.34.3 --activate
pnpm deps:install
Copy-Item .env.example .env.local
pnpm supabase:start
pnpm db:status
```

Copy the local API URL and anon key shown by Supabase CLI into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Keep `.env.local` private and untracked. Use only local Supabase values; no production cloud credentials are needed.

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

| Command                                      | Purpose                                                      |
| -------------------------------------------- | ------------------------------------------------------------ |
| `pnpm deps:install`                          | Install dependencies from the committed lockfile             |
| `pnpm dev`                                   | Start Next.js development server                             |
| `pnpm supabase:start` / `pnpm supabase:stop` | Start/stop local Supabase services                           |
| `pnpm db:status`                             | Show local URLs and generated keys                           |
| `pnpm db:migrate`                            | Apply pending local migrations                               |
| `pnpm db:reset`                              | Destructively recreate local DB, apply migrations, load seed |
| `pnpm db:seed`                               | Same full local reset-and-seed operation as `db:reset`       |
| `pnpm lint` / `pnpm typecheck`               | ESLint and strict TypeScript checks                          |
| `pnpm test` / `pnpm test:e2e`                | Unit tests / Playwright E2E tests                            |
| `pnpm build`                                 | Create a production build for validation                     |

More detailed setup and common fixes: [`docs/LOCAL_SETUP.md`](./docs/LOCAL_SETUP.md). Database and migration conventions: [`docs/DATABASE.md`](./docs/DATABASE.md). Architecture: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md). Future deployment options: [`docs/CLOUD_MIGRATION.md`](./docs/CLOUD_MIGRATION.md).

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
