import { z } from "zod";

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

export const messageBodySchema = z
  .string()
  .trim()
  .min(1, "Message cannot be empty.")
  .max(1000, "Message is too long.");

export const senderNameSchema = z
  .string()
  .trim()
  .min(1, "Sender name cannot be empty.")
  .max(32, "Sender name is too long.");

export function assertValidMessageBody(body: string) {
  return parseDomainString(messageBodySchema, body);
}

export function assertValidSenderName(senderName: string) {
  return parseDomainString(senderNameSchema, senderName);
}

function parseDomainString(schema: z.ZodString, value: string) {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new DomainError(result.error.issues[0]?.message ?? "Invalid value.");
  }

  return result.data;
}
