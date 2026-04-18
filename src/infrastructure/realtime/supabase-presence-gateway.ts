import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import type {
  PresenceGateway,
  PresenceState,
} from "@/application/ports/presence-gateway";

export class SupabasePresenceGateway implements PresenceGateway {
  constructor(private readonly supabase: SupabaseClient) {}

  subscribe(roomCode: string, onChange: (state: PresenceState) => void) {
    const channel = this.supabase.channel(`room:${roomCode}`);

    channel
      .on("presence", { event: "sync" }, () => {
        onChange({ onlineCount: countPresence(channel) });
      })
      .subscribe();

    return () => {
      void this.supabase.removeChannel(channel);
    };
  }
}

function countPresence(channel: RealtimeChannel) {
  return Object.keys(channel.presenceState()).length;
}
