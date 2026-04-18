import { createRoomCode } from "@/domain/value-objects/room-code";

export type PrepareCreateRoomResult = {
  roomCode: string;
};

export function prepareCreateRoom(): PrepareCreateRoomResult {
  return {
    roomCode: createRoomCode(),
  };
}
