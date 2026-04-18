export type RoomDto = {
  id: string;
  code: string;
  name: string | null;
  status: "active" | "expired" | "closed";
  createdAt: string;
  expiresAt: string;
  lastActivityAt: string;
};
