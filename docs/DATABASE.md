# Database and local Supabase

## Local services

Start Docker Desktop, then run `pnpm supabase:start` from the repository root. Supabase CLI starts local PostgreSQL and its Auth, Storage, Studio, and email-capture services. The database listens at `127.0.0.1:54322`; the API listens at `127.0.0.1:54321`; Studio is at `http://127.0.0.1:54323`.

Use `pnpm db:status` to see local connection values. Copy only the local API URL and anon key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. These are machine-local values. Never commit `.env.local` or place a service-role key in a `NEXT_PUBLIC_` variable.

## Migrations and development seed

- `pnpm db:migrate` applies pending migrations to the running local database.
- `pnpm db:reset` drops/recreates the local database, applies every migration, and loads `supabase/seed.sql`.
- `pnpm db:seed` is an alias for the same full reset-and-seed operation; it is not a non-destructive seed-only command.
- `pnpm supabase:stop` stops local services without deleting the database volume.

Seeded Pune service-area rows are inactive examples for development. They do not claim RasoiGo currently serves those areas. Activate or replace them only when real service coverage has been confirmed.

## Schema notes

The first migration creates `public.service_areas` with public read access limited to active rows; anonymous/authenticated clients cannot write service-area configuration. Customer registration creates a row in `public.customer_profiles` through an Auth user trigger. Row-level security lets authenticated customers read and update only their own profile name; profile creation is restricted to the trigger. Account email remains in Supabase Auth. The customer address book stores multiple addresses per user, with at most one optional default address and row-level policies restricting each customer to their own rows. PIN codes are validated for six-digit format; they are not checked against active service areas. A subsequent migration creates a private `profile-photos` Storage bucket. Authenticated Storage policies require the first object path segment to match `auth.uid()`, so a user's files must be stored under `<user-id>/<filename>`.

Migrations are the source of truth. Add changes as new timestamped SQL files rather than editing an already-applied migration. Review grants, RLS policies, defaults, and destructive operations before applying schema changes to any hosted database.
