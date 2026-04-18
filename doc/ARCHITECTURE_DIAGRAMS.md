# Realtime Chat 架構圖

這份文件用 Mermaid 圖說明目前的系統架構、依賴方向、DI 組裝方式與主要資料流。

## 1. 分層架構

```mermaid
flowchart TB
  subgraph Presentation["Presentation Layer / 呈現層"]
    AppRoutes["src/app<br/>Next.js routes 與 server actions"]
    Pages["src/presentation/pages<br/>HomePage、RoomPage"]
    UI["src/components/ui<br/>shadcn/ui 基礎元件"]
  end

  subgraph Application["Application Layer / 應用層"]
    UseCases["src/application/use-cases<br/>createRoom、sendMessage、prepareJoinRoom"]
    Ports["src/application/ports<br/>RoomRepository、MessageRepository、PresenceGateway"]
    DTOs["src/application/dto<br/>RoomDto、MessageDto"]
  end

  subgraph Domain["Domain Layer / 領域層"]
    Entities["src/domain/entities<br/>Room、Message"]
    ValueObjects["src/domain/value-objects<br/>RoomCode"]
    Policies["src/domain/policies<br/>RoomExpirationPolicy"]
    DomainErrors["src/domain/errors<br/>DomainError"]
  end

  subgraph Infrastructure["Infrastructure Layer / 基礎建設層"]
    Container["src/infrastructure/container<br/>server-container"]
    PrismaClient["src/infrastructure/prisma<br/>PrismaClient"]
    Repositories["src/infrastructure/repositories<br/>PrismaRoomRepository、PrismaMessageRepository"]
    Realtime["src/infrastructure/realtime<br/>SupabasePresenceGateway"]
    Storage["src/infrastructure/storage<br/>LocalDisplayNameStore"]
  end

  subgraph External["外部系統"]
    SupabaseDb["Supabase Postgres"]
    SupabaseRealtime["Supabase Realtime / Presence"]
    BrowserStorage["瀏覽器 localStorage"]
  end

  Pages --> AppRoutes
  Pages --> UI
  AppRoutes --> Container
  Container --> UseCases
  Container --> Repositories
  UseCases --> Ports
  UseCases --> Entities
  UseCases --> ValueObjects
  UseCases --> Policies
  Repositories -. 實作 .-> Ports
  Repositories --> PrismaClient
  PrismaClient --> SupabaseDb
  Realtime --> SupabaseRealtime
  Storage --> BrowserStorage
```

## 2. 依賴方向

```mermaid
flowchart LR
  Presentation["presentation / app"] --> Application["application"]
  Application --> Domain["domain"]
  Infrastructure["infrastructure"] --> Application
  Infrastructure --> Domain
  Shared["shared"] --> SharedOnly["不依賴業務層"]

  ServerAction["server action"] --> Container["server container"]
  Container --> Ports["application ports"]
  Container --> Adapters["infrastructure adapters"]

  Domain -. 不可以 import .-> Infrastructure
  Application -. 不可以 import .-> Infrastructure
  ClientComponent["client component"] -. 不可以 import .-> Container
```

規則：

- `domain` 放核心規則，不 import Next.js、Prisma、Supabase 或 browser API。
- `application` 透過 ports 協調 use case，不 import infrastructure adapter。
- `src/infrastructure/container/server-container.ts` 是 server-side composition root。
- Server action 可以使用 container；client component 不可以使用 container。

## 3. Server Dependency Container

```mermaid
flowchart TB
  ServerAction["src/app/actions.ts<br/>createRoomAction"] --> GetContainer["getServerContainer()"]

  subgraph Container["src/infrastructure/container/server-container.ts"]
    UseCaseRegistry["useCases<br/>createRoom、sendMessage"]
    RepositoryRegistry["repositories<br/>roomRepository、messageRepository"]
  end

  GetContainer --> UseCaseRegistry
  GetContainer --> RepositoryRegistry

  RepositoryRegistry --> RoomRepo["PrismaRoomRepository"]
  RepositoryRegistry --> MessageRepo["PrismaMessageRepository"]

  RoomRepo -. 實作 .-> RoomPort["RoomRepository port"]
  MessageRepo -. 實作 .-> MessagePort["MessageRepository port"]

  UseCaseRegistry --> CreateRoom["createRoom use case"]
  UseCaseRegistry --> SendMessage["sendMessage use case"]

  CreateRoom --> RoomPort
  SendMessage --> MessagePort
  SendMessage --> RoomPort
```

`server-container` 刻意保持小型。它只負責集中組裝 server-side dependencies，避免 server action 到處直接 `new PrismaRoomRepository()`。

## 4. 建立房間流程

這條流程目前已完成，首頁按下「建立新房間」後會真的寫入 `rooms` table。

```mermaid
sequenceDiagram
  autonumber
  actor User as 使用者
  participant HomePage as HomePage<br/>Client Component
  participant Action as createRoomAction<br/>Server Action
  participant Container as getServerContainer
  participant UseCase as createRoom
  participant RoomRepo as RoomRepository<br/>PrismaRoomRepository
  participant Prisma as Prisma Client
  participant DB as Supabase Postgres
  participant Router as Next Router

  User->>HomePage: 點擊「建立新房間」
  HomePage->>HomePage: 用 Zod 驗證暱稱
  HomePage->>Action: createRoomAction()
  Action->>Container: getServerContainer()
  Container-->>Action: 回傳 useCases 與 repositories
  Action->>UseCase: createRoom({}, { roomRepository })
  UseCase->>UseCase: createRoomCode()
  UseCase->>RoomRepo: findByCode(code)
  RoomRepo->>Prisma: room.findUnique()
  Prisma->>DB: 用 code 查詢 rooms
  DB-->>Prisma: room 或 null
  Prisma-->>RoomRepo: 查詢結果
  RoomRepo-->>UseCase: 既有 room 或 null
  UseCase->>UseCase: getDefaultRoomExpiresAt()
  UseCase->>RoomRepo: create({ code, expiresAt })
  RoomRepo->>Prisma: room.create()
  Prisma->>DB: 寫入 rooms
  DB-->>Prisma: 建立後的 row
  Prisma-->>RoomRepo: room record
  RoomRepo-->>UseCase: Room entity shape
  UseCase-->>Action: RoomDto
  Action-->>HomePage: { ok: true, roomCode }
  HomePage->>HomePage: 將暱稱存到 localStorage
  HomePage->>Router: push(/room/[code])
```

建立房間失敗流程：

```mermaid
flowchart TD
  Start["建立房間請求"] --> Try["進入 createRoomAction try block"]
  Try --> Success{"房間建立成功？"}
  Success -- 是 --> Ok["回傳 { ok: true, roomCode }"]
  Success -- 否 --> Catch["catch error"]
  Catch --> Log["console.error(error)"]
  Log --> Fail["回傳 { ok: false, error }"]
  Fail --> UI["HomePage 顯示錯誤訊息"]
```

## 5. 加入房間流程

這條流程目前只完成格式驗證，還沒有查資料庫確認房間是否存在或是否過期。

```mermaid
sequenceDiagram
  autonumber
  actor User as 使用者
  participant HomePage as HomePage<br/>Client Component
  participant Prepare as prepareJoinRoom
  participant RoomCode as RoomCode schema
  participant Router as Next Router

  User->>HomePage: 輸入房間代碼並點擊「加入房間」
  HomePage->>HomePage: 用 Zod 驗證暱稱
  HomePage->>Prepare: prepareJoinRoom({ roomCode })
  Prepare->>RoomCode: assertValidRoomCode(roomCode)
  RoomCode-->>Prepare: 正規化後的 room code
  Prepare-->>HomePage: { roomCode }
  HomePage->>HomePage: 將暱稱存到 localStorage
  HomePage->>Router: push(/room/[code])
```

目標流程：

```mermaid
flowchart TB
  HomePage["HomePage"] --> JoinAction["joinRoomAction"]
  JoinAction --> Container["getServerContainer()"]
  Container --> JoinUseCase["joinRoom use case"]
  JoinUseCase --> RoomRepo["RoomRepository.findByCode()"]
  RoomRepo --> Prisma["Prisma Client"]
  Prisma --> DB["Supabase Postgres"]
  JoinUseCase --> Check["檢查房間存在且 canJoinRoom()"]
  Check --> Result["回傳成功或 domain error"]
  Result --> HomePage
```

## 6. 送出訊息流程

目前 application use case 和 repository ports 已存在，UI 與 realtime wiring 還沒接完。

```mermaid
sequenceDiagram
  autonumber
  participant RoomPage as RoomPage / Composer
  participant Action as sendMessageAction<br/>未來新增
  participant Container as getServerContainer
  participant UseCase as sendMessage
  participant MessageRepo as MessageRepository
  participant RoomRepo as RoomRepository
  participant Prisma as Prisma Client
  participant DB as Supabase Postgres
  participant Realtime as Supabase Realtime

  RoomPage->>Action: 送出訊息
  Action->>Container: getServerContainer()
  Container-->>Action: sendMessage 與 repositories
  Action->>UseCase: sendMessage(input, dependencies)
  UseCase->>UseCase: 用 Zod 驗證 senderName 與 body
  UseCase->>MessageRepo: create(message)
  MessageRepo->>Prisma: message.create()
  Prisma->>DB: 寫入 messages
  DB-->>Realtime: 廣播 row change
  UseCase->>RoomRepo: updateActivity(roomId, now)
  RoomRepo->>Prisma: room.update()
  Prisma->>DB: 更新 rooms.last_activity_at
  Realtime-->>RoomPage: new message event
```

## 7. 資料庫模型

```mermaid
erDiagram
  rooms ||--o{ messages : contains

  rooms {
    uuid id PK
    text code UK
    text name
    text status
    timestamptz created_at
    timestamptz expires_at
    timestamptz last_activity_at
  }

  messages {
    uuid id PK
    uuid room_id FK
    text sender_name
    text body
    text message_type
    timestamptz created_at
  }
```

## 8. 目前狀態

```mermaid
flowchart LR
  DoneCreate["已完成<br/>建立房間會寫入 DB"]:::done
  DoneDI["已完成<br/>Server dependency container"]:::done
  PartialJoin["部分完成<br/>加入房間只驗證格式"]:::partial
  NextJoin["下一步<br/>JoinRoomUseCase 查 DB"]:::next
  FutureMessages["後續<br/>訊息輸入與 realtime"]:::future

  DoneCreate --> PartialJoin
  DoneDI --> NextJoin
  PartialJoin --> NextJoin
  NextJoin --> FutureMessages

  classDef done fill:#d1fae5,stroke:#059669,color:#064e3b
  classDef partial fill:#fef3c7,stroke:#d97706,color:#78350f
  classDef next fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
  classDef future fill:#f3f4f6,stroke:#6b7280,color:#111827
```
