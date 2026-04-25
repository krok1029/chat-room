import type {
  RealtimeChannel,
  RealtimeChannelSendResponse,
  RealtimePresenceState,
  SupabaseClient,
} from "@supabase/supabase-js";

import type {
  PresenceGateway,
  PresenceState,
} from "@/application/ports/presence-gateway";

const DISPLAY_NAME_STORAGE_KEY = "realtime-chat.display-name";
const PRESENCE_CHANNEL_SUFFIX = ":presence";

export class SupabasePresenceGateway implements PresenceGateway {
  constructor(private readonly supabase: SupabaseClient) {}

  subscribe(roomCode: string, onChange: (state: PresenceState) => void) {
    const channel = this.supabase.channel(`room:${roomCode}${PRESENCE_CHANNEL_SUFFIX}`);
    let hasUnsubscribed = false;

    channel
      .on("presence", { event: "sync" }, () => {
        onChange(getPresenceState(channel));
      })
      .subscribe(async (status, error) => {
        if (error) {
          logPresenceSubscriptionError(error);
          return;
        }

        logPresenceSubscriptionStatus(roomCode, status);

        if (status !== "SUBSCRIBED") {
          return;
        }

        const response = await channel.track(buildPresencePayload());

        if (hasUnsubscribed || response === "ok") {
          return;
        }

        logPresenceTrackError(roomCode, response);
      });

    return () => {
      hasUnsubscribed = true;
      void channel.untrack();
      void this.supabase.removeChannel(channel);
    };
  }
}

function getPresenceState(channel: RealtimeChannel): PresenceState {
  const presenceState = channel.presenceState<PresencePayload>();
  const onlineMembers = listOnlineMembers(presenceState);

  return {
    onlineCount: Object.keys(presenceState).length,
    onlineMembers,
  };
}

function buildPresencePayload() {
  return {
    displayName: getStoredDisplayName(),
    joinedAt: new Date().toISOString(),
  };
}

function getStoredDisplayName() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? "";
}

function listOnlineMembers(presenceState: RealtimePresenceState<PresencePayload>) {
  return Object.values(presenceState)
    .flatMap((presences) => presences.map((presence) => presence.displayName))
    .filter((displayName): displayName is string => Boolean(displayName?.trim()))
    .sort((left, right) => left.localeCompare(right));
}

type PresencePayload = {
  displayName?: string;
  joinedAt?: string;
};

function logPresenceSubscriptionError(error: unknown) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.warn("[realtime] presence subscription error", error);
}

function logPresenceSubscriptionStatus(roomCode: string, status: string) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.info("[realtime] presence subscription status", {
    roomCode,
    status,
  });
}

function logPresenceTrackError(
  roomCode: string,
  response: RealtimeChannelSendResponse,
) {
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  console.warn("[realtime] presence track error", {
    roomCode,
    response,
  });
}
