export type RoomStatus = "active" | "expired" | "closed";

export type Room = {
  id: string;
  code: string;
  name: string | null;
  status: RoomStatus;
  createdAt: Date;
  expiresAt: Date;
  lastActivityAt: Date;
};

export function canJoinRoom(room: Room, now = new Date()) {
  return room.status === "active" && room.expiresAt > now;
}
