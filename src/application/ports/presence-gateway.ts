export type PresenceParticipant = {
  displayName: string;
  key: string;
};

export type PresenceState = {
  onlineCount: number;
  onlineMembers: string[];
  participants: PresenceParticipant[];
  selfParticipantKey: string | null;
};

export interface PresenceGateway {
  subscribe(
    roomCode: string,
    onChange: (state: PresenceState) => void,
  ): () => void;
}
