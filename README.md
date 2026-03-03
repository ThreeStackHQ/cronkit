# CronKit

> Reliable HTTP cron job scheduling for indie SaaS — $9/mo.

## Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Web:** Next.js 14 (App Router, TypeScript)
- **Worker:** Node.js + BullMQ (Redis-backed)
- **DB:** Drizzle ORM + PostgreSQL
- **Auth:** NextAuth.js
- **Payments:** Stripe
- **Email:** Resend

## Packages

| Package | Description |
|---------|-------------|
| `apps/web` | Next.js 14 frontend & API |
| `apps/worker` | BullMQ cron executor |
| `packages/db` | Drizzle schema + client |
| `packages/config` | Shared TS/ESLint config |

## Getting Started

```bash
# Install dependencies
pnpm install

# Copy env
cp .env.example .env.local
# Fill in your values...

# Build all packages
pnpm build

# Dev
pnpm dev
```

## Database

```bash
# Push schema to DB
cd packages/db && pnpm db:push

# Generate migrations
pnpm db:generate

# Open Drizzle Studio
pnpm db:studio
```
