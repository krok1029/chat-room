# Realtime Chat Implementation Plan

## 1. Build Strategy

Ship the project in small phases. Prioritize a working end-to-end chat flow before adding polish.

## 2. Phase 0: Project Setup

### Goal

Create the project skeleton, DDD folder boundaries, and basic development environment.

### Tasks

1. Initialize a Next.js project with TypeScript.
2. Add Tailwind CSS.
3. Add shadcn/ui base configuration and component organization rules.
4. Set up ESLint and DDD-oriented project structure.
5. Add Prisma ORM.
6. Add a lightweight server-side dependency container.
7. Create a Supabase project.
8. Configure environment variables.
9. Add a basic README with setup instructions.

### Deliverable

A local app can run and connect to Supabase Postgres through Prisma.

### DDD Output

- Define presentation, application, domain, and infrastructure layers before feature work starts.
- Keep dependency wiring in `src/infrastructure/container/server-container.ts`.

## 3. Phase 1: Data Model and Backend Setup

### Goal

Prepare the minimum backend needed for rooms and messages.

### Tasks

1. Create `rooms` table.
2. Create `messages` table.
3. Define indexes and foreign keys.
4. Model the schema in Prisma.
5. Generate and apply Prisma migration.
6. Add basic row-level security policy if needed.
7. Enable realtime for the required tables.
8. Decide whether to add a `participants` table now or defer it.

### Deliverable

Prisma supports room creation and message storage against Supabase Postgres.

### Status

Completed. The Prisma schema and initial migration exist, and Supabase Postgres is configured with pooled runtime access plus a direct migration URL.

## 4. Phase 2: Entry Flow

### Goal

Let a user create or join a room with a display name.

### Tasks

1. Build the home page.
2. Add display name input.
3. Add create room action.
4. Add join room action by room code.
5. Persist display name in local storage.
6. Validate empty or invalid input states.
7. Wire server actions through the server dependency container.

### Deliverable

A user can enter a room from the landing page.

### Status

Completed. Users can enter a display name, create a room, join a room by code, and store the display name locally.

## 5. Phase 3: Chat Room UI

### Goal

Render a usable chat interface.

### Tasks

1. Build chat room layout.
2. Add header with room code and participant count.
3. Add scrollable message list.
4. Add composer with shadcn/ui input and button primitives.
5. Add system event styling for join / leave notices.
6. Ensure mobile usability.

### Deliverable

A user can see the room UI and prepare to chat.

### Status

Completed. The room page renders the room code, message list, and composer.

## 6. Phase 4: Realtime Messaging

### Goal

Deliver realtime text chat between multiple users.

### Tasks

1. Insert messages through Prisma.
2. Subscribe to realtime message updates for a room.
3. Render incoming messages in chronological order.
4. Prevent empty message submission.
5. Add message length limit.
6. Keep the message list pinned to the latest message when appropriate.

### Deliverable

Two users in the same room can chat in realtime.

### Status

Completed. Message submission inserts through Prisma, persists to Supabase Postgres, updates `rooms.last_activity_at`, the room client subscribes to Supabase Realtime `messages` inserts, and the message list stays pinned to the latest message when appropriate.

## 7. Phase 5: Presence and Room Events

### Goal

Show who is online and communicate room activity.

### Tasks

1. Track connected participants.
2. Show online participant count.
3. Show join event in the message list.
4. Show leave event in the message list.
5. Handle disconnect and page refresh edge cases.

### Deliverable

Users can understand room activity and current presence.

### Status

Completed. The room client tracks Supabase Presence, shows the live online participant count, renders the current online member list, removes presence on cleanup, and writes join and leave system events into the shared message stream.

## 8. Phase 6: MVP Hardening

### Goal

Make the app stable enough to share.

### Tasks

1. Handle missing room and expired room states.
2. Add loading, empty, and error states.
3. Prevent duplicate rapid submissions.
4. Sanitize message rendering.
5. Add basic rate limiting strategy.
6. Test desktop and mobile layouts.

### Deliverable

The MVP is stable for real usage.

### Status

Completed. The app now handles missing and expired room states, provides a direct room-link flow when no display name is stored yet, includes room-page loading / empty / error states, shows message timestamps in the chat UI, prevents duplicate rapid submissions in the composer, hardens message rendering for long lines, preserved newlines, and control-character cleanup, includes database-backed production rate limiting with a local in-memory fallback, and verifies the core flow with Playwright smoke/e2e coverage on desktop and a Pixel 7 mobile viewport.

## 9. Phase 7: Deployment

### Goal

Ship a usable public version.

### Tasks

1. Deploy frontend to Vercel.
2. Configure production environment variables.
3. Verify Supabase production settings.
4. Run smoke tests on room creation and messaging.
5. Share the live URL and collect feedback.

### Deliverable

A public MVP deployment is available.

## 10. Suggested Milestone Order

1. Setup
2. Data model
3. Entry flow
4. Chat room UI
5. Realtime messaging
6. Presence
7. Hardening
8. Deployment

## 11. Recommended v1.1 After MVP

- Typing indicator
- Emoji support
- Room rename
- Message persistence policy
- Basic moderation tools
- Optional sign-in

## 12. Risks

- Presence tracking is more subtle than basic message broadcasting.
- Realtime subscriptions may create duplicate events if the client lifecycle is not handled carefully.
- Anonymous chat increases the need for basic spam and abuse protection.
- Mobile chat UX can break easily if keyboard behavior is not tested early.

## 13. Immediate Next Tasks

Current next tasks:

1. Deploy the MVP to Vercel and run the smoke test against production.
2. Apply production migrations and confirm the scheduled cleanup job appears in Supabase Cron.
3. Decide whether room expiration should also extend from `last_activity_at`, not only the fixed `expires_at`.
