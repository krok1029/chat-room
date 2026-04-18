import { assertValidRoomCode } from "@/domain/value-objects/room-code";

export type PrepareJoinRoomInput = {
  roomCode: string;
};

export type PrepareJoinRoomResult = {
  roomCode: string;
};

export function prepareJoinRoom(
  input: PrepareJoinRoomInput,
): PrepareJoinRoomResult {
  return {
    roomCode: assertValidRoomCode(input.roomCode),
  };
}
