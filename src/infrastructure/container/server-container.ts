import { createRoom } from "@/application/use-cases/create-room";
import { getRoomConversation } from "@/application/use-cases/get-room-conversation";
import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import { sendMessage } from "@/application/use-cases/send-message";
import { PrismaMessageRepository } from "@/infrastructure/repositories/prisma-message-repository";
import { PrismaRoomRepository } from "@/infrastructure/repositories/prisma-room-repository";

type ServerContainer = {
  useCases: {
    createRoom: typeof createRoom;
    getRoomConversation: typeof getRoomConversation;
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
  if (!globalForContainer.serverContainer) {
    const roomRepository = new PrismaRoomRepository();
    const messageRepository = new PrismaMessageRepository();

    globalForContainer.serverContainer = {
      useCases: {
        createRoom,
        getRoomConversation,
        sendMessage,
      },
      repositories: {
        messageRepository,
        roomRepository,
      },
    };
  }

  return globalForContainer.serverContainer;
}
