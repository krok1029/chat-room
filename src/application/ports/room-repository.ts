import type { Room } from "@/domain/entities/room";

export type CreateRoomInput = {
  code: string;
  name?: string | null;
  expiresAt: Date;
};

export interface RoomRepository {
  create(input: CreateRoomInput): Promise<Room>;
  findByCode(code: string): Promise<Room | null>;
  updateActivity(roomId: string, lastActivityAt: Date): Promise<void>;
}
