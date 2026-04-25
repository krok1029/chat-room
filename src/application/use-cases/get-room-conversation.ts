import type { MessageDto } from "@/application/dto/message-dto";
import type { RoomDto } from "@/application/dto/room-dto";
import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import type { Message } from "@/domain/entities/message";
import { canJoinRoom, type Room } from "@/domain/entities/room";

export type GetRoomConversationInput = {
  roomCode: string;
};

export type RoomConversationResult =
  | {
      state: "missing";
    }
  | {
      state: "expired";
      room: RoomDto;
      messages: MessageDto[];
    }
  | {
      state: "ready";
      room: RoomDto;
      messages: MessageDto[];
    };

export async function getRoomConversation(
  input: GetRoomConversationInput,
  dependencies: {
    messageRepository: MessageRepository;
    roomRepository: RoomRepository;
  },
): Promise<RoomConversationResult> {
  const room = await dependencies.roomRepository.findByCode(input.roomCode);

  if (!room) {
    return {
      state: "missing",
    };
  }

  const messages = await dependencies.messageRepository.listByRoom(room.id);
  const conversation = {
    room: mapRoomToDto(room),
    messages: messages.map(mapMessageToDto),
  };

  if (!canJoinRoom(room)) {
    return {
      state: "expired",
      ...conversation,
    };
  }

  return {
    state: "ready",
    ...conversation,
  };
}

function mapRoomToDto(room: Room): RoomDto {
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    status: room.status,
    createdAt: room.createdAt.toISOString(),
    expiresAt: room.expiresAt.toISOString(),
    lastActivityAt: room.lastActivityAt.toISOString(),
  };
}

function mapMessageToDto(message: Message): MessageDto {
  return {
    id: message.id,
    roomId: message.roomId,
    senderName: message.senderName,
    body: message.body,
    messageType: message.messageType,
    createdAt: message.createdAt.toISOString(),
  };
}
