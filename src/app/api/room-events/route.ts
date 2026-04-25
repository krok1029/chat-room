import { NextResponse } from "next/server";

import type { LogRoomEventInput } from "@/application/use-cases/log-room-event";
import { getServerContainer } from "@/infrastructure/container/server-container";

type RoomEventRequestBody = {
  eventType?: "join" | "leave";
  participantName?: string;
  roomCode?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RoomEventRequestBody;

    if (!body.eventType || !body.participantName || !body.roomCode) {
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid room event payload.",
        },
        { status: 400 },
      );
    }

    const input: LogRoomEventInput = {
      eventType: body.eventType,
      participantName: body.participantName,
      roomCode: body.roomCode,
    };
    const container = getServerContainer();

    await container.useCases.logRoomEvent(input, {
      messageRepository: container.repositories.messageRepository,
      roomRepository: container.repositories.roomRepository,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        ok: false,
        error: "Failed to record room event.",
      },
      { status: 500 },
    );
  }
}
