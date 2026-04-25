"use server";

import { revalidatePath } from "next/cache";

import { getServerContainer } from "@/infrastructure/container/server-container";
import { enforceRateLimit } from "@/shared/utils/rate-limit";

const MESSAGE_RATE_LIMIT_WINDOW_MS = 10_000;
const MESSAGE_RATE_LIMIT_MAX_HITS = 5;

export type CreateRoomActionState =
  | {
      ok: true;
      roomCode: string;
    }
  | {
      ok: false;
      error: string;
    };

export async function createRoomAction(): Promise<CreateRoomActionState> {
  try {
    const container = getServerContainer();
    const room = await container.useCases.createRoom(
      {},
      {
        roomRepository: container.repositories.roomRepository,
      },
    );

    return {
      ok: true,
      roomCode: room.code,
    };
  } catch (error) {
    console.error(error);

    return {
      ok: false,
      error: "目前無法建立房間，請稍後再試。",
    };
  }
}

export type SendMessageActionInput = {
  roomCode: string;
  senderName: string;
  body: string;
};

export type SendMessageActionState =
  | {
      ok: true;
    }
  | {
      ok: false;
      error: string;
    };

export async function sendMessageAction(
  input: SendMessageActionInput,
): Promise<SendMessageActionState> {
  try {
    const rateLimit = enforceRateLimit({
      key: `message:${input.roomCode}:${input.senderName.trim().toLowerCase()}`,
      limit: MESSAGE_RATE_LIMIT_MAX_HITS,
      windowMs: MESSAGE_RATE_LIMIT_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return {
        ok: false,
        error: "送出太頻繁了，請稍等一下再試。",
      };
    }

    const container = getServerContainer();
    const room = await container.repositories.roomRepository.findByCode(
      input.roomCode,
    );

    if (!room) {
      return {
        ok: false,
        error: "找不到這個房間。",
      };
    }

    await container.useCases.sendMessage(
      {
        roomId: room.id,
        senderName: input.senderName,
        body: input.body,
      },
      {
        messageRepository: container.repositories.messageRepository,
        roomRepository: container.repositories.roomRepository,
      },
    );

    revalidatePath(`/room/${room.code}`);

    return {
      ok: true,
    };
  } catch (error) {
    console.error(error);

    return {
      ok: false,
      error: "目前無法送出訊息，請稍後再試。",
    };
  }
}
