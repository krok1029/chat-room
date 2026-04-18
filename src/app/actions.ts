"use server";

import { getServerContainer } from "@/infrastructure/container/server-container";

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
