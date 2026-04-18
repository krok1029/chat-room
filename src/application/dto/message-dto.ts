export type MessageDto = {
  id: string;
  roomId: string;
  senderName: string;
  body: string;
  messageType: "user" | "system";
  createdAt: string;
};
