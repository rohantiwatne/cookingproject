# Architecture

RasoiGo is a website-only Next.js App Router application. Local development is the default: the Next.js app uses Supabase CLI services on the developer machine, and no production cloud credentials are required.

## Layers and boundaries

- `src/app/`: routes, layouts, metadata, and thin Route Handlers.
- `src/components/`: shared site chrome and accessible presentation components.
- `src/features/`: reserved for feature-specific UI and orchestration as workflows are introduced.
- `src/lib/validation/`: Zod schemas for environment and domain input.
- `src/lib/database/`: persistence-facing repositories; SQL and Supabase query details stay here.
- `src/lib/services/`: reserved for business rules that compose repositories. Route Handlers must call this layer rather than embedding business logic.
- `src/lib/supabase/`: server/browser Supabase clients using injected environment configuration.
- `src/types/`: shared and database-facing TypeScript types.
- `supabase/migrations/`: versioned PostgreSQL changes, including RLS and storage policy definitions.

The initial service-area Route Handler is intentionally thin: it delegates to the database repository. Customer email/password registration and sign-in use Supabase Auth; registration creates a customer profile through a database trigger. Customer routes use Next.js Proxy to refresh and verify sessions, and customers can sign out of the current session from their portal. The customer profile page reads and updates the signed-in customer's name under row-level security; the sign-in email is read-only. Customers can create, edit, remove, and choose a default saved address. Address PIN codes are format-checked only; active service-area coverage is not yet enforced. Other customer, cook, and admin pages remain layout shells; bookings, payments, assignments, and other business workflows are not implemented in Phase 1.

## Local services

Supabase CLI runs PostgreSQL, Auth, Storage, Studio, and local email capture in Docker containers. The app talks to the local API endpoint using `NEXT_PUBLIC_SUPABASE_URL` and the local anon key. Never expose the service-role key to browser code. Keep `.env.local` untracked.

Supabase Auth is enabled locally with email confirmation disabled for development convenience. This is local configuration only; the production auth policy must be reviewed before deployment. The profile photo bucket is private, limited to common image formats and 5 MiB, with object policies restricting paths to the authenticated user's ID.

## Portability

Business logic uses framework-neutral TypeScript and PostgreSQL. Next.js Route Handlers can be hosted on any Node-compatible platform. Supabase Auth/Storage have local, self-hosted, and hosted deployment options; storage access is behind Supabase's API rather than Vercel Blob. Keep provider URLs and public keys in environment variables. See [CLOUD_MIGRATION.md](./CLOUD_MIGRATION.md) before choosing a production provider.
