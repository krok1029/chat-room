import type { Room } from "@/domain/entities/room";

const DEFAULT_ROOM_LIFETIME_HOURS = 24;

export function getDefaultRoomExpiresAt(now = new Date()) {
  return new Date(now.getTime() + DEFAULT_ROOM_LIFETIME_HOURS * 60 * 60 * 1000);
}

export function isRoomExpired(
  room: Pick<Room, "expiresAt" | "status">,
  now = new Date(),
) {
  return room.status !== "active" || room.expiresAt <= now;
}
