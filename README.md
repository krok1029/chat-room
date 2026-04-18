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

Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
DATABASE_URL=
```

## Current Status

The project skeleton is initialized with:

- Home page at `/`
- Room page at `/room/[code]`
- shadcn/ui-compatible `Button`, `Input`, `Card`, `Badge`, and `Field`
- Initial DDD layer boundaries
- Server-side dependency container for wiring use cases to infrastructure
- Prisma repository placeholders
- Supabase presence gateway placeholder

Prisma schema, Supabase database setup, and realtime wiring are the next implementation steps.
