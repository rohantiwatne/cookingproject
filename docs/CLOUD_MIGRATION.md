# Cloud migration options (future phase)

No cloud resources or deployment pipelines are part of Phase 1. The application is designed to run locally first and can be evaluated for AWS or another provider only after local development and testing are successful.

## PostgreSQL and Supabase

1. Choose a managed PostgreSQL provider (for example, Amazon RDS/Aurora PostgreSQL or another PostgreSQL-compatible service) and verify extensions, connection limits, backups, and TLS requirements.
2. Take a tested backup of local/staging data and apply reviewed `supabase/migrations` to a staging database. Never use development seed data as production customer or cook records.
3. If retaining Supabase Auth/Storage, point the deployment at a hosted or self-hosted Supabase instance using environment configuration. If replacing them, plan explicit identity migration, password-reset strategy, object migration, and authorization-policy replacement; PostgreSQL compatibility alone does not migrate Auth users or Storage metadata.
4. Keep production secrets in the selected host's secret manager and use least-privilege credentials. Do not copy local keys into GitHub, source files, images, or `.env.example`.

## Application hosting

The Next.js Node runtime and Route Handlers can run on a Node-compatible container or managed application service, including AWS App Runner, ECS/Fargate, or another provider. Build a container and operate it behind HTTPS with health checks, structured logs, graceful shutdown, and a documented Node version. Vercel is optional and is not required by the app architecture.

## File storage

Supabase Storage can remain in place or be replaced behind a storage adapter implementing upload, download, and delete operations. For S3-compatible storage, use private buckets, short-lived signed URLs, server-side authorization, content-type/size validation, and a migration plan for existing object keys. Keep vendor SDKs in the storage adapter, not in UI or business rules.

## Background work

There are no background jobs in Phase 1. If cook assignment, notifications, or recurring booking processing needs asynchronous work later, define idempotent job contracts and retry/dead-letter behavior behind a provider-neutral service boundary. Evaluate SQS/EventBridge, a managed queue, or a workflow platform at that point; do not provision infrastructure before requirements are known.

## Rollout checklist

- Select a hosting, database, identity, and storage provider based on operational requirements.
- Review threat model, RLS, authentication settings, secrets, retention, and India privacy/legal obligations.
- Test migration, backup restore, rollback, health checks, and recovery from a clean checkout.
- Configure CI/CD only after local and staging tests pass; this phase intentionally adds CI validation but no cloud deployment workflow.
