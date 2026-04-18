import { DomainError } from "@/domain/errors/domain-error";

const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;

export function normalizeRoomCode(value: string) {
  return value.trim().toUpperCase();
}

export function assertValidRoomCode(value: string) {
  const normalized = normalizeRoomCode(value);

  if (!ROOM_CODE_PATTERN.test(normalized)) {
    throw new DomainError("Invalid room code.");
  }

  return normalized;
}

export function createRoomCode() {
  let code = "";

  for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
    const characterIndex = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[characterIndex];
  }

  return code;
}
