# Realtime Chat 架構說明

## 1. 架構目標

這個專案採用「輕量 DDD」架構。

目標不是把 side project 做成大型企業系統，而是讓程式碼在一開始就有清楚邊界：

- UI 不直接混入商業規則
- Prisma 和 Supabase 不滲透到 domain layer
- use case 負責串接流程
- domain 保留最核心的聊天室規則
- infrastructure 負責外部服務與技術細節

## 2. 技術組合

目前專案使用：

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui-compatible components
- Prisma ORM
- Supabase Postgres + Realtime
- Vercel deployment target

## 3. 專案目錄總覽

```text
src/
  app/                 Next.js routes 與全域樣式
  components/ui/       shadcn/ui 風格的基礎 UI 元件
  presentation/        畫面、頁面組合、hooks、view models
  application/         use cases、DTO、ports
  domain/              entities、value objects、policies、domain errors
  infrastructure/      DI container、Prisma、Supabase、repositories、realtime、storage adapters
  shared/              共用工具與常數
```

## 4. 各層職責

## Presentation Layer

位置：

```text
src/presentation/
src/components/ui/
src/app/
```

負責：

- 顯示畫面
- 收集使用者輸入
- 處理表單互動
- 顯示 loading / error / empty state
- 呼叫 application layer 的 use case

不應該負責：

- 判斷房間是否過期
- 驗證訊息是否符合 domain 規則
- 直接散落呼叫 Prisma 或 Supabase
- 寫入資料庫欄位 mapping

目前例子：

- `src/presentation/pages/home-page.tsx`
- `src/presentation/pages/room-page.tsx`
- `src/components/ui/button.tsx`
- `src/components/ui/card.tsx`
- `src/components/ui/field.tsx`

## Application Layer

位置：

```text
src/application/
```

負責：

- 定義使用者操作背後的流程
- 串接 domain 規則與 repository
- 定義 ports，也就是外部依賴的介面
- 回傳 presentation layer 可以使用的結果

不應該負責：

- React component
- Tailwind class
- Prisma Client 細節
- Supabase SDK 細節
- SQL 欄位 mapping

目前例子：

- `src/application/use-cases/prepare-create-room.ts`
- `src/application/use-cases/prepare-join-room.ts`
- `src/application/use-cases/send-message.ts`
- `src/application/ports/room-repository.ts`
- `src/application/ports/message-repository.ts`
- `src/application/ports/presence-gateway.ts`

## Domain Layer

位置：

```text
src/domain/
```

負責：

- 表達聊天室核心概念
- 定義商業規則
- 驗證 value object
- 定義 entity 的基本行為
- 定義 policy，例如房間過期規則

不應該負責：

- React
- Next.js
- Prisma
- Supabase
- localStorage
- HTTP request
- 資料庫 schema 細節

目前例子：

- `src/domain/entities/room.ts`
- `src/domain/entities/message.ts`
- `src/domain/value-objects/room-code.ts`
- `src/domain/policies/room-expiration-policy.ts`
- `src/domain/errors/domain-error.ts`

## Infrastructure Layer

位置：

```text
src/infrastructure/
```

負責：

- 實作 application layer 定義的 ports
- 組裝 server-side use case 與 infrastructure dependencies
- 使用 Prisma 連接資料庫
- 連接 Supabase Realtime / Presence
- 做資料庫 record 與 domain entity 的 mapping
- 處理 realtime subscription
- 處理 localStorage 等外部技術細節

不應該負責：

- 決定 domain 規則
- 決定 UI 呈現方式
- 把 Prisma 型別往上層外漏
- 把 Supabase 型別往上層外漏

目前例子：

- `src/infrastructure/prisma/client.ts`
- `src/infrastructure/container/server-container.ts`
- `src/infrastructure/supabase/client.ts`
- `src/infrastructure/repositories/prisma-room-repository.ts`
- `src/infrastructure/repositories/prisma-message-repository.ts`
- `src/infrastructure/realtime/supabase-presence-gateway.ts`
- `src/infrastructure/storage/local-display-name-store.ts`

## Shared Layer

位置：

```text
src/shared/
```

負責：

- 跨層共用的純工具
- 常數
- 不含商業規則的小型 helper

目前例子：

- `src/shared/utils/cn.ts`
- `src/shared/constants/app.ts`

## 5. 依賴方向

建議依賴方向如下：

```text
presentation -> application -> domain
infrastructure -> application
infrastructure -> domain
shared -> no business dependency
```

重點：

- `domain` 不依賴任何其他業務層
- `application` 可以依賴 `domain`
- `presentation` 可以依賴 `application`
- `infrastructure` 實作 `application/ports`
- `application` 不直接依賴 `infrastructure`
- server action / server route 可以透過 `infrastructure/container` 組裝 use case dependencies

也就是：

```text
Use case 依賴 repository interface
Prisma repository 實作 repository interface
Server action 從 container 取得 repository 實作後呼叫 use case
UI 呼叫 server action，而不是直接碰 Prisma 或 Supabase
```

## 6. 依賴注入的位置

這個專案使用輕量 dependency injection，也就是 server-side composition root。

目前位置：

```text
src/infrastructure/container/server-container.ts
```

規則：

- `server-container` 可以建立 Prisma repository、Supabase gateway 等 infrastructure adapter
- `server-container` 對外提供 use case 與 repository wiring
- use case 仍然透過 explicit parameters 接收 dependencies
- `domain` 和 `application` 不可以 import container
- client component 不可以 import container
- server action / server component 才能使用 container

這不是大型 DI framework，只是集中管理 server-side dependencies，避免 action 到處 `new PrismaRoomRepository()`。

## 7. 現在的第一條流程

目前建立房間已經走完整資料庫流程：

```text
HomePage
  -> createRoomAction()
  -> getServerContainer()
  -> createRoom()
  -> RoomRepository interface
  -> PrismaRoomRepository
  -> rooms table
  -> redirect to /room/[code]
```

目前 join room 仍是前端版 flow：

```text
HomePage
  -> prepareJoinRoom()
  -> assertValidRoomCode()
  -> redirect to /room/[code]
```

下一步應該把 `prepareJoinRoom` 升級成真正的 `JoinRoomUseCase`，查詢資料庫確認房間存在且未過期。

## 8. shadcn/ui 的位置

shadcn/ui 只屬於 presentation layer。

目前基礎元件放在：

```text
src/components/ui/
```

這些元件可以被頁面和 feature component 使用，但不應該被 `application`、`domain`、`infrastructure` import。

正確：

```text
src/presentation/pages/home-page.tsx
  imports Button from "@/components/ui/button"
```

不正確：

```text
src/domain/entities/message.ts
  imports Button from "@/components/ui/button"
```

## 9. Prisma 與 Supabase 的位置

Prisma 與 Supabase 只應該出現在 infrastructure layer。

Prisma 負責資料庫 ORM、migration、CRUD repository 實作。
Supabase 負責 Postgres hosting、Realtime subscription、Presence。

正確：

```text
src/infrastructure/repositories/prisma-room-repository.ts
src/infrastructure/realtime/supabase-presence-gateway.ts
```

不正確：

```text
src/presentation/pages/home-page.tsx
```

如果頁面需要建立房間，應該呼叫 application use case，而不是直接呼叫 Prisma 或 Supabase。

## 10. 新功能應該怎麼加

新增功能時，優先用 vertical slice 的方式做。

例如要做「送出訊息」：

1. 先確認 domain 規則
2. 補 application use case
3. 補 repository port 或沿用現有 port
4. 補 infrastructure repository 實作，資料庫 CRUD 優先用 Prisma
5. 在 `server-container` 補 dependency wiring
6. 最後接到 presentation UI 或 server action

建議順序：

```text
domain rule
  -> use case
  -> port
  -> infrastructure adapter
  -> server container
  -> UI
```

但實作上可以小步前進，不需要一次把所有抽象都做滿。

## 11. 目前應避免的過度設計

暫時不要加入：

- domain event bus
- complex aggregate root
- factory everywhere
- CQRS
- event sourcing
- microservice boundary
- 複雜 dependency injection framework

這些目前都不是 MVP 必要成本。
目前使用的 `server-container` 只是輕量 composition root，用來集中組裝 server-side dependencies。

## 12. 下一步建議

下一個最合理的開發目標是：

```text
真正加入房間
```

也就是：

1. 新增 `JoinRoomUseCase`
2. 使用 `RoomRepository.findByCode()` 查房間
3. 檢查房間存在且未過期
4. 在 `server-container` 補 join room wiring
5. 首頁按下「加入房間」後真的查資料庫
6. 成功後導向 `/room/[code]`

這會讓 entry flow 的 create / join 都走完整資料庫流程。
