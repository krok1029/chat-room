import type { MessageDto } from "@/application/dto/message-dto";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";

type MessageRealtimeRecord = {
  id: string;
  room_id: string;
  sender_name: string;
  body: string;
  message_type: string;
  created_at: string;
};

type SubscribeToRoomMessagesInput = {
  onMessage: (message: MessageDto) => void;
  roomId: string;
};

const NOOP_UNSUBSCRIBE = () => {};

export function subscribeToRoomMessages({
  onMessage,
  roomId,
}: SubscribeToRoomMessagesInput) {
  let supabase: ReturnType<typeof createSupabaseBrowserClient>;

  try {
    supabase = createSupabaseBrowserClient();
  } catch (error) {
    console.warn(error);
    return NOOP_UNSUBSCRIBE;
  }

  const channel = supabase
    .channel(`room:${roomId}:messages`)
    .on<MessageRealtimeRecord>(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        onMessage(mapMessageRecordToDto(payload.new));
      },
    )
    .subscribe((status, error) => {
      if (error) {
        logSubscriptionError(error);
        return;
      }

      logSubscriptionStatus(roomId, status);
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

function logSubscriptionError(error: unknown) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.warn("[realtime] messages subscription error", error);
}

function logSubscriptionStatus(roomId: string, status: string) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.info("[realtime] messages subscription status", {
    roomId,
    status,
  });
}

function mapMessageRecordToDto(record: MessageRealtimeRecord): MessageDto {
  return {
    id: record.id,
    roomId: record.room_id,
    senderName: record.sender_name,
    body: record.body,
    messageType: record.message_type === "system" ? "system" : "user",
    createdAt: record.created_at,
  };
}
