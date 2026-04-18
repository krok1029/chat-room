import type { RoomDto } from "@/application/dto/room-dto";
import type { RoomRepository } from "@/application/ports/room-repository";
import type { Room } from "@/domain/entities/room";
import { getDefaultRoomExpiresAt } from "@/domain/policies/room-expiration-policy";
import { createRoomCode } from "@/domain/value-objects/room-code";

const MAX_ROOM_CODE_ATTEMPTS = 5;

export type CreateRoomInput = {
  name?: string | null;
};

export async function createRoom(
  input: CreateRoomInput,
  dependencies: {
    roomRepository: RoomRepository;
  },
): Promise<RoomDto> {
  for (let attempt = 0; attempt < MAX_ROOM_CODE_ATTEMPTS; attempt += 1) {
    const code = createRoomCode();
    const existingRoom = await dependencies.roomRepository.findByCode(code);

    if (existingRoom) {
      continue;
    }

    const room = await dependencies.roomRepository.create({
      code,
      name: input.name ?? null,
      expiresAt: getDefaultRoomExpiresAt(),
    });

    return mapRoomToDto(room);
  }

  throw new Error("Unable to generate a unique room code.");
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
