import type {
  RealtimeChannel,
  RealtimeChannelSendResponse,
  RealtimePresenceState,
  SupabaseClient,
} from "@supabase/supabase-js";

import type {
  PresenceParticipant,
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
    const sessionId = crypto.randomUUID();

    channel
      .on("presence", { event: "sync" }, () => {
        onChange(getPresenceState(channel, sessionId));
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

        const response = await channel.track(buildPresencePayload(sessionId));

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

function getPresenceState(
  channel: RealtimeChannel,
  sessionId: string,
): PresenceState {
  const presenceState = channel.presenceState<PresencePayload>();
  const participants = listParticipants(presenceState);
  const onlineMembers = listOnlineMembers(presenceState);

  return {
    onlineCount: Object.keys(presenceState).length,
    onlineMembers,
    participants,
    selfParticipantKey: findSelfParticipantKey(participants, sessionId),
  };
}

function buildPresencePayload(sessionId: string) {
  return {
    displayName: getStoredDisplayName(),
    joinedAt: new Date().toISOString(),
    sessionId,
  };
}

function getStoredDisplayName() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? "";
}

function listOnlineMembers(presenceState: RealtimePresenceState<PresencePayload>) {
  return listParticipants(presenceState)
    .map((participant) => participant.displayName)
    .sort((left, right) => left.localeCompare(right));
}

type PresenceParticipantSnapshot = PresenceParticipant & {
  sessionId?: string;
};

function listParticipants(
  presenceState: RealtimePresenceState<PresencePayload>,
): PresenceParticipantSnapshot[] {
  return Object.entries(presenceState)
    .flatMap(([key, presences]) =>
      presences.map((presence) => ({
        key,
        displayName: presence.displayName ?? "",
        sessionId: presence.sessionId,
      })),
    )
    .filter((participant) => Boolean(participant.displayName.trim()))
    .sort((left, right) => left.key.localeCompare(right.key));
}

function findSelfParticipantKey(
  participants: PresenceParticipantSnapshot[],
  sessionId: string,
) {
  return (
    participants.find((participant) => participant.sessionId === sessionId)?.key ??
    null
  );
}

type PresencePayload = {
  displayName?: string;
  joinedAt?: string;
  sessionId?: string;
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
