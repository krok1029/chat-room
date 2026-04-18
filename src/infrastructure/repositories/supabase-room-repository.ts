import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  CreateRoomInput,
  RoomRepository,
} from "@/application/ports/room-repository";
import type { Room, RoomStatus } from "@/domain/entities/room";

type RoomRecord = {
  id: string;
  code: string;
  name: string | null;
  status: RoomStatus;
  created_at: string;
  expires_at: string;
  last_activity_at: string;
};

export class SupabaseRoomRepository implements RoomRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: CreateRoomInput): Promise<Room> {
    const { data, error } = await this.supabase
      .from("rooms")
      .insert({
        code: input.code,
        name: input.name ?? null,
        expires_at: input.expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return mapRoomRecord(data as RoomRecord);
  }

  async findByCode(code: string): Promise<Room | null> {
    const { data, error } = await this.supabase
      .from("rooms")
      .select()
      .eq("code", code)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data ? mapRoomRecord(data as RoomRecord) : null;
  }

  async updateActivity(roomId: string, lastActivityAt: Date): Promise<void> {
    const { error } = await this.supabase
      .from("rooms")
      .update({ last_activity_at: lastActivityAt.toISOString() })
      .eq("id", roomId);

    if (error) {
      throw error;
    }
  }
}

function mapRoomRecord(record: RoomRecord): Room {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    status: record.status,
    createdAt: new Date(record.created_at),
    expiresAt: new Date(record.expires_at),
    lastActivityAt: new Date(record.last_activity_at),
  };
}
