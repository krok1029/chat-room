import { DomainError } from "@/domain/errors/domain-error";

export type MessageType = "user" | "system";

export type Message = {
  id: string;
  roomId: string;
  senderName: string;
  body: string;
  messageType: MessageType;
  createdAt: Date;
};

export function assertValidMessageBody(body: string) {
  const trimmedBody = body.trim();

  if (!trimmedBody) {
    throw new DomainError("Message cannot be empty.");
  }

  if (trimmedBody.length > 1000) {
    throw new DomainError("Message is too long.");
  }

  return trimmedBody;
}

export function assertValidSenderName(senderName: string) {
  const trimmedSenderName = senderName.trim();

  if (!trimmedSenderName) {
    throw new DomainError("Sender name cannot be empty.");
  }

  if (trimmedSenderName.length > 32) {
    throw new DomainError("Sender name is too long.");
  }

  return trimmedSenderName;
}
