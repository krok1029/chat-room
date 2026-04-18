# Realtime Chat

Temporary realtime chat rooms built with Next.js, shadcn/ui, Supabase Realtime, and a lightweight DDD structure.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui-compatible components
- Supabase Database + Realtime
- Vercel deployment target

## Project Structure

```text
src/
  app/                 Next.js routes and global styles
  components/ui/       shadcn/ui primitives
  presentation/        pages, feature UI, hooks, view models
  application/         use cases, DTOs, ports
  domain/              entities, value objects, policies, domain errors
  infrastructure/      Supabase, repositories, realtime, storage adapters
  shared/              shared utilities and constants
```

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
```

## Current Status

The project skeleton is initialized with:

- Home page at `/`
- Room page at `/room/[code]`
- shadcn/ui-compatible `Button`, `Input`, `Card`, `Badge`, and `Field`
- Initial DDD layer boundaries
- Supabase repository and presence gateway placeholders

Supabase schema and realtime wiring are the next implementation step.
