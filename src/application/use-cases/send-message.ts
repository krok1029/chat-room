import type { MessageRepository } from "@/application/ports/message-repository";
import type { RoomRepository } from "@/application/ports/room-repository";
import {
  assertValidMessageBody,
  assertValidSenderName,
} from "@/domain/entities/message";

export type SendMessageInput = {
  roomId: string;
  senderName: string;
  body: string;
};

export async function sendMessage(
  input: SendMessageInput,
  dependencies: {
    messageRepository: MessageRepository;
    roomRepository: RoomRepository;
  },
) {
  const body = assertValidMessageBody(input.body);
  const senderName = assertValidSenderName(input.senderName);

  const message = await dependencies.messageRepository.create({
    roomId: input.roomId,
    senderName,
    body,
    messageType: "user",
  });

  await dependencies.roomRepository.updateActivity(input.roomId, new Date());

  return message;
}
