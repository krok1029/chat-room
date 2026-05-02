import { NextResponse } from "next/server";

import type { LogRoomEventInput } from "@/application/use-cases/log-room-event";
import { getServerContainer } from "@/infrastructure/container/server-container";

const ROOM_EVENT_RATE_LIMIT_WINDOW_MS = 10_000;
const ROOM_EVENT_RATE_LIMIT_MAX_HITS = 10;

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
    const rateLimit = await container.services.rateLimiter.enforce({
      key: `room-event:${input.roomCode}:${input.eventType}:${input.participantName.trim().toLowerCase()}`,
      limit: ROOM_EVENT_RATE_LIMIT_MAX_HITS,
      windowMs: ROOM_EVENT_RATE_LIMIT_WINDOW_MS,
    });

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: "Room events are being sent too quickly.",
        },
        { status: 429 },
      );
    }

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
