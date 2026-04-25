export type PresenceState = {
  onlineCount: number;
  onlineMembers: string[];
};

export interface PresenceGateway {
  subscribe(
    roomCode: string,
    onChange: (state: PresenceState) => void,
  ): () => void;
}
