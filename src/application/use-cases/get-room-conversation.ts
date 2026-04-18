import type { MessageDto } from "@/application/dto/message-dto";
import type { RoomDto } from "@/application/dto/room-dto";
import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import type { Message } from "@/domain/entities/message";
import type { Room } from "@/domain/entities/room";

export type GetRoomConversationInput = {
  roomCode: string;
};

export type RoomConversationDto = {
  room: RoomDto;
  messages: MessageDto[];
};

export async function getRoomConversation(
  input: GetRoomConversationInput,
  dependencies: {
    messageRepository: MessageRepository;
    roomRepository: RoomRepository;
  },
): Promise<RoomConversationDto | null> {
  const room = await dependencies.roomRepository.findByCode(input.roomCode);

  if (!room) {
    return null;
  }

  const messages = await dependencies.messageRepository.listByRoom(room.id);

  return {
    room: mapRoomToDto(room),
    messages: messages.map(mapMessageToDto),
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
