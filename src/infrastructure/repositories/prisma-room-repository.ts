import type { RoomRepository } from "@/application/ports/room-repository";
import type { Room, RoomStatus } from "@/domain/entities/room";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma as defaultPrisma } from "@/infrastructure/prisma/client";

type RoomRecord = {
  id: string;
  code: string;
  name: string | null;
  status: string;
  createdAt: Date;
  expiresAt: Date;
  lastActivityAt: Date;
};

export class PrismaRoomRepository implements RoomRepository {
  constructor(private readonly prisma: PrismaClient = defaultPrisma) {}

  async create(input: Parameters<RoomRepository["create"]>[0]): Promise<Room> {
    const room = await this.prisma.room.create({
      data: {
        code: input.code,
        name: input.name ?? null,
        expiresAt: input.expiresAt,
      },
    });

    return mapRoomRecord(room);
  }

  async findByCode(code: string): Promise<Room | null> {
    const room = await this.prisma.room.findUnique({
      where: { code },
    });

    return room ? mapRoomRecord(room) : null;
  }

  async updateActivity(roomId: string, lastActivityAt: Date): Promise<void> {
    await this.prisma.room.update({
      where: { id: roomId },
      data: { lastActivityAt },
    });
  }
}

function mapRoomRecord(record: RoomRecord): Room {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    status: record.status as RoomStatus,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    lastActivityAt: record.lastActivityAt,
  };
}
