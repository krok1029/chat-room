import type { Message, MessageType } from "@/domain/entities/message";

export type CreateMessageInput = {
  roomId: string;
  senderName: string;
  body: string;
  messageType: MessageType;
};

export interface MessageRepository {
  create(input: CreateMessageInput): Promise<Message>;
  listByRoom(roomId: string): Promise<Message[]>;
}
