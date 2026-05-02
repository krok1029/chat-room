import { createRoom } from "@/application/use-cases/create-room";
import { getRoomConversation } from "@/application/use-cases/get-room-conversation";
import { logRoomEvent } from "@/application/use-cases/log-room-event";
import type { MessageRepository } from "@/application/ports/message-repository";
import type { RateLimiter } from "@/application/ports/rate-limiter";
import type { RoomRepository } from "@/application/ports/room-repository";
import { sendMessage } from "@/application/use-cases/send-message";
import { MemoryRateLimiter } from "@/infrastructure/rate-limit/memory-rate-limiter";
import { PostgresRateLimiter } from "@/infrastructure/rate-limit/postgres-rate-limiter";
import { PrismaMessageRepository } from "@/infrastructure/repositories/prisma-message-repository";
import { PrismaRoomRepository } from "@/infrastructure/repositories/prisma-room-repository";

type ServerContainer = {
  useCases: {
    createRoom: typeof createRoom;
    getRoomConversation: typeof getRoomConversation;
    logRoomEvent: typeof logRoomEvent;
    sendMessage: typeof sendMessage;
  };
  repositories: {
    messageRepository: MessageRepository;
    roomRepository: RoomRepository;
  };
  services: {
    rateLimiter: RateLimiter;
  };
};

const globalForContainer = globalThis as unknown as {
  serverContainer?: ServerContainer;
};

export function getServerContainer(): ServerContainer {
  const roomRepository =
    globalForContainer.serverContainer?.repositories.roomRepository ??
    new PrismaRoomRepository();
  const messageRepository =
    globalForContainer.serverContainer?.repositories.messageRepository ??
    new PrismaMessageRepository();
  const rateLimiter =
    globalForContainer.serverContainer?.services.rateLimiter ??
    createRateLimiter();

  globalForContainer.serverContainer = {
    useCases: {
      createRoom,
      getRoomConversation,
      logRoomEvent,
      sendMessage,
    },
    repositories: {
      messageRepository,
      roomRepository,
    },
    services: {
      rateLimiter,
    },
  };

  return globalForContainer.serverContainer;
}

function createRateLimiter(): RateLimiter {
  if (process.env.RATE_LIMIT_STORAGE === "memory") {
    return new MemoryRateLimiter();
  }

  if (process.env.RATE_LIMIT_STORAGE === "database") {
    return new PostgresRateLimiter();
  }

  return process.env.NODE_ENV === "production"
    ? new PostgresRateLimiter()
    : new MemoryRateLimiter();
}
