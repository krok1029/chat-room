export type PresenceState = {
  onlineCount: number;
};

export interface PresenceGateway {
  subscribe(roomCode: string, onChange: (state: PresenceState) => void): () => void;
}
