# Realtime Chat Tech Stack Recommendation

## 1. Recommended Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui

### Backend / Realtime

- Supabase
- Supabase Realtime
- Postgres
- Prisma ORM

### Deployment

- Vercel for frontend deployment
- Supabase for Postgres hosting and realtime backend
- Prisma for type-safe database access and migrations

## 2. Why This Stack

This stack is the most pragmatic choice for the current MVP.

- Next.js gives a fast setup for a web app and is already familiar in this workspace.
- shadcn/ui fits well with Tailwind and keeps the UI layer fast to assemble without locking the domain model to a component framework.
- Supabase reduces backend setup time because auth, database, and realtime features are available together.
- Prisma keeps database reads and writes type-safe while preserving clean repository boundaries.
- Vercel is the easiest deployment path for a small side project.
- Postgres gives room to grow later if you want message history, user accounts, or moderation features.

## 3. Recommended MVP Architecture

### Client

- Home page for display name and room entry
- Chat room page for messages, presence, and input
- Local storage for temporary display name persistence

### Server / Data

- `rooms` table for chat rooms
- `messages` table for chat messages
- Prisma Client for server-side CRUD through repository implementations
- Supabase Realtime subscription for new messages in a room
- Supabase presence or a lightweight custom presence approach for online count

## 4. Suggested Data Model

### `rooms`

- `id`
- `code`
- `name`
- `created_at`
- `is_active`

### `messages`

- `id`
- `room_id`
- `sender_name`
- `body`
- `created_at`
- `message_type`

### Optional `participants`

- `id`
- `room_id`
- `display_name`
- `joined_at`
- `last_seen_at`

## 5. Realtime Strategy

### Messages

- Insert a message into the `messages` table
- Subscribe to room-specific message changes
- Update the UI immediately when a new message is received

### Presence

- Track current users in the room
- Show online participant count
- Optionally emit join / leave system events into the message list

## 6. MVP Feature Mapping

### Create and Join Room

- Next.js route handling
- Prisma repository backed by the `rooms` table

### Send Message

- Client form submission
- Insert to `messages` through Prisma
- Realtime subscription updates all clients

### Online Count

- Supabase presence or participant heartbeat logic

### Join / Leave Notice

- System message row or transient presence event

## 7. Alternatives Considered

### Firebase

Good choice for speed, but less flexible than Postgres if the project grows.

### Socket.IO with Custom Backend

More control, but too much setup for this MVP. You would spend time building infrastructure instead of shipping the product.

### Pusher / Ably

Strong realtime services, but they add another paid dependency earlier than necessary.

## 8. Recommendation

Choose:

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Prisma ORM
- Supabase Postgres + Realtime
- Vercel
- Lightweight DDD structure inside the app

This keeps the system simple, deployable, and realistic for a side project MVP.

## 9. DDD Positioning

This project should use lightweight DDD, not heavy enterprise DDD.

- Keep domain rules independent from UI, Prisma, and Supabase details
- Put use cases in an application layer
- Treat Prisma and Supabase as infrastructure
- Keep Next.js pages, shadcn/ui components, and view logic in the presentation layer

The goal is to preserve clean boundaries without slowing down a small MVP.

## 10. Deferred Decisions

- Whether room history should be persisted permanently
- Whether anonymous users should later upgrade to accounts
- Whether presence should use a built-in provider or custom heartbeat logic
- Whether messages should support optimistic UI from day one
