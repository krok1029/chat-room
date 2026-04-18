"use server";

import { createRoom } from "@/application/use-cases/create-room";
import { PrismaRoomRepository } from "@/infrastructure/repositories/prisma-room-repository";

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
    const room = await createRoom(
      {},
      {
        roomRepository: new PrismaRoomRepository(),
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
