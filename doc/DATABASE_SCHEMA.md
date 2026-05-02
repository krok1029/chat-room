# Realtime Chat Database Schema

## 1. Product Decisions This Schema Assumes

- Rooms are temporary
- No login system
- Messages persist only while a room is active
- Room access happens through room code or room link

## 2. Schema Overview

The MVP uses two chat tables, one server-only rate-limit table, and one optional participant table.

Prisma is the source of truth for the application data model and migrations. Supabase provides the Postgres database plus Realtime / Presence capabilities.

### Required

- `rooms`
- `messages`
- `rate_limit_hits`

### Optional for v1

- `participants`

For the simplest first version, you can skip `participants` and use Supabase Presence for online count. If you want easier debugging and more explicit room activity records, add `participants`.

## 3. `rooms` Table

Purpose: store active chat rooms and their lifecycle.

### Columns

- `id` UUID primary key
- `code` text unique not null
- `name` text null
- `status` text not null default `'active'`
- `created_at` timestamptz not null default `now()`
- `expires_at` timestamptz not null
- `last_activity_at` timestamptz not null default `now()`

### Notes

- `code` is the short room identifier used in URLs and manual join flow.
- `name` can be optional in MVP.
- `status` can later support values like `active`, `expired`, or `closed`.
- `expires_at` supports temporary-room cleanup.
- `last_activity_at` helps extend or expire rooms based on activity.

## 4. `messages` Table

Purpose: store room messages while the room is alive.

### Columns

- `id` UUID primary key
- `room_id` UUID not null references `rooms(id)` on delete cascade
- `sender_name` text not null
- `body` text not null
- `message_type` text not null default `'user'`
- `created_at` timestamptz not null default `now()`

### Notes

- `message_type` should support at least `user`, `system`.
- System messages can represent join / leave events.
- `on delete cascade` ensures room cleanup also removes messages.

## 5. `rate_limit_hits` Table

Purpose: store short-lived rate-limit hits so production limits work across serverless instances.

### Columns

- `id` UUID primary key
- `rate_limit_key` text not null
- `hit_at` timestamptz not null default `now()`
- `created_at` timestamptz not null default `now()`

### Notes

- Application code writes this table only from server-side actions and route handlers.
- Browser roles are denied by RLS policy.
- Old hits can be cleaned with `delete_expired_chat_data()`.

## 6. Optional `participants` Table

Purpose: track room presence in a more explicit way.

### Columns

- `id` UUID primary key
- `room_id` UUID not null references `rooms(id)` on delete cascade
- `session_id` text not null
- `display_name` text not null
- `joined_at` timestamptz not null default `now()`
- `last_seen_at` timestamptz not null default `now()`
- `is_online` boolean not null default `true`

### Notes

- `session_id` should come from client session state, not auth.
- This table is useful if you want recoverable participant counts.
- For strict MVP speed, Presence alone is simpler.

## 7. Recommended Constraints

### `rooms`

- unique index on `code`
- check `char_length(code) >= 4`
- check `status in ('active', 'expired', 'closed')`

### `messages`

- check `char_length(trim(body)) > 0`
- check `char_length(body) <= 1000`
- check `message_type in ('user', 'system')`
- check `char_length(trim(sender_name)) > 0`
- check `char_length(sender_name) <= 32`

## 8. Recommended Indexes

- index on `rooms(code)`
- index on `rooms(status, expires_at)`
- index on `messages(room_id, created_at)`
- index on `rate_limit_hits(rate_limit_key, hit_at)`
- optional index on `participants(room_id, is_online)`

## 9. Room Lifecycle Design

Suggested room behavior:

1. When a room is created, set `expires_at` to now plus a fixed duration.
2. When a message is sent, update `last_activity_at`.
3. Optionally extend `expires_at` when new activity happens.
4. Expired rooms should reject new joins.
5. A cleanup job can delete expired rooms and cascade-delete messages.

### Suggested MVP Rule

- Room expires after 24 hours of inactivity

This is simple and predictable. You can shorten it later if you want the product to feel more temporary.

## 10. Presence Strategy Recommendation

For MVP:

- Use Supabase Presence for live online count
- Store join / leave as system messages only if needed for UX
- Do not rely on `participants` as the source of truth unless Presence becomes insufficient

This avoids extra write complexity while still giving users room activity feedback.

## 11. Realtime Flow

### Send Message

1. Client validates input
2. Insert row into `messages` through Prisma
3. Supabase Realtime broadcasts change
4. Clients subscribed to the room render the new message
5. Update `rooms.last_activity_at`

### Join Room

1. Client enters display name and room code
2. Server checks room exists and is still active
3. Client subscribes to room messages and presence
4. Optional system message records the join event

## 12. Supabase Runtime Settings

The migration `20260502000000_rate_limits_and_supabase_runtime` version-controls these deployment-sensitive settings:

- RLS enabled on `rooms`, `messages`, and `rate_limit_hits`
- public read policies for room and message subscription payloads
- deny-all browser policy for `rate_limit_hits`
- Realtime publication enrollment for `messages` when `supabase_realtime` exists
- `delete_expired_chat_data()` helper for expired rooms and stale rate-limit hits

The migration `20260502001000_schedule_expired_chat_cleanup` enables `pg_cron` and schedules `delete-expired-chat-data` every 15 minutes.

## 13. Minimal Prisma Shape

This is the current Prisma model shape. The generated migration produces equivalent Postgres tables.

```prisma
model Room {
  id             String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code           String    @unique
  name           String?
  status         String    @default("active")
  createdAt      DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  expiresAt      DateTime  @map("expires_at") @db.Timestamptz(6)
  lastActivityAt DateTime  @default(now()) @map("last_activity_at") @db.Timestamptz(6)
  messages       Message[]

  @@index([status, expiresAt])
  @@map("rooms")
}

model Message {
  id          String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  roomId      String   @map("room_id") @db.Uuid
  senderName  String   @map("sender_name")
  body        String
  messageType String   @default("user") @map("message_type")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  room        Room     @relation(fields: [roomId], references: [id], onDelete: Cascade)

  @@index([roomId, createdAt])
  @@map("messages")
}

model RateLimitHit {
  id        String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  key       String   @map("rate_limit_key")
  hitAt     DateTime @default(now()) @map("hit_at") @db.Timestamptz(6)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@index([key, hitAt])
  @@map("rate_limit_hits")
}
```

## 14. Minimal SQL Shape

This is the intended structure, not final migration SQL.

```sql
create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_activity_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  sender_name text not null,
  body text not null,
  message_type text not null default 'user',
  created_at timestamptz not null default now()
);

create table rate_limit_hits (
  id uuid primary key default gen_random_uuid(),
  rate_limit_key text not null,
  hit_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
```

## 15. What To Build Next

The core schema, rate-limit table, Supabase runtime migration, and scheduled cleanup job are in place. Next database-related work:

1. Confirm the `delete-expired-chat-data` job is active in Supabase Cron after production migration deploy.
2. Decide whether room expiration should also extend from `last_activity_at`, not only the fixed `expires_at`.
3. Decide whether to keep presence in Supabase Presence only or add a `participants` table later.
