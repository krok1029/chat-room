# Realtime Chat DDD Architecture

## 1. Goal

Use a lightweight DDD structure that keeps business rules clean without overengineering a small MVP.

## 2. Recommended Layers

### Presentation

Responsible for UI, routes, forms, and user interaction.

Examples:

- Next.js routes
- React components
- shadcn/ui-based UI primitives and composed feature components
- form handlers
- client-side state for UI only

### Application

Responsible for use cases and orchestration.

Examples:

- `create-room`
- `join-room`
- `send-message`
- `load-room-messages`
- `track-presence`

This layer coordinates repositories and domain rules but should not contain framework-specific UI code.

### Domain

Responsible for core business concepts and rules.

Examples:

- `Room`
- `Message`
- `RoomCode`
- validation rules
- room expiration policy

This layer should not depend on Next.js, Prisma, Supabase, or browser APIs.

### Infrastructure

Responsible for external systems and technical implementation details.

Examples:

- Prisma room repository
- Prisma message repository
- realtime subscription adapter
- local storage adapter
- clock / id generation utilities if abstracted

## 3. Recommended Bounded Context

For MVP, keep a single bounded context:

- `chat`

Do not split into multiple bounded contexts yet. That would be unnecessary complexity at this stage.

## 4. Recommended Project Shape

```text
src/
  app/
    page.tsx
    room/[code]/page.tsx

  presentation/
    pages/
    components/
    hooks/
    view-models/

  application/
    use-cases/
    dto/
    ports/

  domain/
    entities/
    value-objects/
    services/
    policies/
    errors/

  infrastructure/
    prisma/
    supabase/
    repositories/
    realtime/
    storage/

  shared/
    types/
    utils/
    constants/
```

## 5. Responsibilities by Layer

### Presentation Layer Should

- collect user input
- render room and message views
- call application use cases
- handle loading and error UI states

### Presentation Layer Should Not

- contain room expiration rules
- contain message validation business rules
- query Prisma or Supabase directly from random UI components

### Application Layer Should

- execute feature-level actions
- coordinate repository calls
- enforce use-case flow
- return DTOs suitable for presentation

### Application Layer Should Not

- render UI
- know Tailwind or React details
- contain SQL, Prisma-specific logic, or Supabase-specific logic directly

### Domain Layer Should

- define invariants
- validate message and room rules
- model room lifecycle concepts

### Domain Layer Should Not

- import Prisma Client
- import Supabase SDK
- import Next.js modules
- depend on browser storage

### Infrastructure Layer Should

- implement repositories
- map database records to domain/application shapes
- execute database reads and writes through Prisma
- manage realtime subscriptions
- integrate with local storage and environment config

## 6. Core Domain Concepts

### Entity: Room

Suggested responsibilities:

- hold room identity
- track active vs expired state
- expose whether join is allowed

### Entity: Message

Suggested responsibilities:

- enforce non-empty content
- enforce message length limits
- distinguish user vs system message

### Value Object: RoomCode

Suggested responsibilities:

- normalize room code format
- validate allowed length and characters

### Policy: RoomExpirationPolicy

Suggested responsibilities:

- determine whether a room is expired
- determine whether activity should extend room lifetime

## 7. Example Use Cases

- `CreateRoomUseCase`
- `JoinRoomUseCase`
- `SendMessageUseCase`
- `ListMessagesUseCase`
- `SubscribeToRoomMessagesUseCase`
- `TrackRoomPresenceUseCase`

## 8. Recommended Ports

These interfaces should live in the application layer.

- `RoomRepository`
- `MessageRepository`
- `PresenceGateway`
- `LocalProfileStore`

Infrastructure implements them.

## 9. Example Repository Split

### `RoomRepository`

- create room
- find room by code
- update room activity
- expire old rooms

### `MessageRepository`

- create message
- list messages by room
- subscribe to room messages

## 10. Practical Guidance

For this MVP, do not create abstraction just for the sake of purity.

Good:

- one use-case file per feature
- one repository interface per aggregate concern
- simple domain entities or policy functions

Avoid:

- factories everywhere
- event bus before you actually need it
- deep inheritance
- splitting every tiny helper into a separate layer

## 11. Recommended First Implementation Steps

1. Create the DDD folder structure
2. Define repository interfaces
3. Model `Room` and `Message`
4. Implement Prisma repositories
5. Build use cases for create room, join room, and send message
6. Connect presentation routes to use cases

## 12. Suggested Initial Feature Slice

Build vertically, not layer-by-layer only.

First slice:

1. `CreateRoomUseCase`
2. room repository implementation
3. home page create-room form
4. redirect to room page

Then:

1. `JoinRoomUseCase`
2. room lookup
3. room page loader

Then:

1. `SendMessageUseCase`
2. message repository
3. composer UI
4. realtime subscription
