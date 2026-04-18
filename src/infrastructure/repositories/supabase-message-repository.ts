import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  CreateMessageInput,
  MessageRepository,
} from "@/application/ports/message-repository";
import type { Message, MessageType } from "@/domain/entities/message";

type MessageRecord = {
  id: string;
  room_id: string;
  sender_name: string;
  body: string;
  message_type: MessageType;
  created_at: string;
};

export class SupabaseMessageRepository implements MessageRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: CreateMessageInput): Promise<Message> {
    const { data, error } = await this.supabase
      .from("messages")
      .insert({
        room_id: input.roomId,
        sender_name: input.senderName,
        body: input.body,
        message_type: input.messageType,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return mapMessageRecord(data as MessageRecord);
  }

  async listByRoom(roomId: string): Promise<Message[]> {
    const { data, error } = await this.supabase
      .from("messages")
      .select()
      .eq("room_id", roomId)
      .order("created_at", { ascending: true });

    if (error) {
      throw error;
    }

    return (data as MessageRecord[]).map(mapMessageRecord);
  }
}

function mapMessageRecord(record: MessageRecord): Message {
  return {
    id: record.id,
    roomId: record.room_id,
    senderName: record.sender_name,
    body: record.body,
    messageType: record.message_type,
    createdAt: new Date(record.created_at),
  };
}
