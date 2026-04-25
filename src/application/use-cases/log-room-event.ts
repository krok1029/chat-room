import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import { assertValidMessageBody, assertValidSenderName } from "@/domain/entities/message";
import { canJoinRoom } from "@/domain/entities/room";

export type RoomEventType = "join" | "leave";

export type LogRoomEventInput = {
  eventType: RoomEventType;
  participantName: string;
  roomCode: string;
};

const SYSTEM_SENDER_NAME = "System";

export async function logRoomEvent(
  input: LogRoomEventInput,
  dependencies: {
    messageRepository: MessageRepository;
    roomRepository: RoomRepository;
  },
) {
  const participantName = assertValidSenderName(input.participantName);
  const room = await dependencies.roomRepository.findByCode(input.roomCode);
  
  if (!room || !canJoinRoom(room)) {
    return null;
  }

  const body = assertValidMessageBody(
    input.eventType === "join"
      ? `${participantName} 加入了聊天室。`
      : `${participantName} 離開了聊天室。`,
  );

  const message = await dependencies.messageRepository.create({
    roomId: room.id,
    senderName: SYSTEM_SENDER_NAME,
    body,
    messageType: "system",
  });

  await dependencies.roomRepository.updateActivity(room.id, new Date());

  return message;
}
