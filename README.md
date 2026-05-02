# Realtime Chat

Temporary realtime chat rooms built with Next.js, shadcn/ui, Prisma, Supabase Realtime, and a lightweight DDD structure.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui-compatible components
- Prisma ORM
- Supabase Postgres + Realtime
- Vercel deployment target

## Project Structure

```text
src/
  app/                 Next.js routes and global styles
  components/ui/       shadcn/ui primitives
  presentation/        pages, feature UI, hooks, view models
  application/         use cases, DTOs, ports
  domain/              entities, value objects, policies, domain errors
  infrastructure/      DI container, Prisma, Supabase, repositories, realtime, storage adapters
  shared/              shared utilities and constants
```

## Documentation

- [架構圖與資料流](doc/ARCHITECTURE_DIAGRAMS.md)
- [中文架構說明](doc/ARCHITECTURE_ZH.md)
- [DDD 架構說明](doc/DDD_ARCHITECTURE.md)
- [資料庫 schema](doc/DATABASE_SCHEMA.md)

## Getting Started

Install dependencies:

```bash
yarn install
```

Run the development server:

```bash
yarn dev
```

Open `http://localhost:3000`.

## Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# Optional legacy fallback:
# NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

`DATABASE_URL` should use Supabase connection pooling for app runtime traffic.
`DIRECT_URL` should use the direct database connection for Prisma migrations.
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` should use Supabase's browser-safe publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` still works as a fallback during the key transition.

Apply existing migrations to the configured database:

```bash
yarn prisma migrate deploy
```

## Verification

Run static checks:

```bash
yarn typecheck
yarn lint
```

Run the smoke/e2e path across desktop Chromium and a Pixel 7 mobile viewport:

```bash
yarn e2e
```

For mobile-only layout verification:

```bash
yarn e2e:mobile
```

## Current Status

The project currently supports:

- Home page at `/`
- Room page at `/room/[code]`
- shadcn/ui-compatible `Button`, `Input`, `Card`, `Badge`, and `Field`
- Initial DDD layer boundaries
- Server-side dependency container for wiring use cases to infrastructure
- Prisma schema and migration for `rooms` and `messages`
- Supabase Postgres connection through Prisma
- Room creation through `createRoomAction`
- Room message loading through `getRoomConversation`
- Message submission through `sendMessageAction`
- Message persistence in Supabase Postgres
- Room message subscription through Supabase Realtime
- Room presence subscription and live online count through Supabase Realtime Presence
- Join and non-empty-room leave system messages in the shared room timeline
- Message timestamps in the chat UI
- Invalid / expired room handling and direct-link display-name entry flow
- Room loading, empty, and error states
- Duplicate rapid-submission protection in the chat composer
- Hardened message rendering for long text, newlines, and control characters
- `rooms.last_activity_at` update when messages are sent
- Playwright smoke/e2e coverage for create room -> two-session messaging
- Pixel 7 viewport verification for the core chat path
- Database-backed production rate limiting with local in-memory fallback
- Supabase runtime migration for RLS, Realtime publication, and scheduled cleanup support

Deployment is the next implementation step.
