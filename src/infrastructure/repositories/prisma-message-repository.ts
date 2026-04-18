import type { MessageRepository } from "@/application/ports/message-repository";
import type { Message, MessageType } from "@/domain/entities/message";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma as defaultPrisma } from "@/infrastructure/prisma/client";

type MessageRecord = {
  id: string;
  roomId: string;
  senderName: string;
  body: string;
  messageType: string;
  createdAt: Date;
};

export class PrismaMessageRepository implements MessageRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async create(
    input: Parameters<MessageRepository["create"]>[0],
  ): Promise<Message> {
    const message = await this.prisma.message.create({
      data: {
        roomId: input.roomId,
        senderName: input.senderName,
        body: input.body,
        messageType: input.messageType,
      },
    });

    return mapMessageRecord(message);
  }

  async listByRoom(roomId: string): Promise<Message[]> {
    const messages = await this.prisma.message.findMany({
      where: { roomId },
      orderBy: { createdAt: "asc" },
    });

    return messages.map(mapMessageRecord);
  }
}

function mapMessageRecord(record: MessageRecord): Message {
  return {
    id: record.id,
    roomId: record.roomId,
    senderName: record.senderName,
    body: record.body,
    messageType: record.messageType as MessageType,
    createdAt: record.createdAt,
  };
}
