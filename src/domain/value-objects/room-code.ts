import { z } from "zod";

import { DomainError } from "@/domain/errors/domain-error";

const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,12}$/, "Invalid room code.");

export function normalizeRoomCode(value: string) {
  return value.trim().toUpperCase();
}

export function assertValidRoomCode(value: string) {
  const result = roomCodeSchema.safeParse(value);

  if (!result.success) {
    throw new DomainError(result.error.issues[0]?.message ?? "Invalid room code.");
  }

  return result.data;
}

export function createRoomCode() {
  let code = "";

  for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
    const characterIndex = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[characterIndex];
  }

  return code;
}
