import { createRoom } from "@/application/use-cases/create-room";
import { getRoomConversation } from "@/application/use-cases/get-room-conversation";
import { logRoomEvent } from "@/application/use-cases/log-room-event";
import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import { sendMessage } from "@/application/use-cases/send-message";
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
  };

  return globalForContainer.serverContainer;
}
