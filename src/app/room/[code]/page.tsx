import { getServerContainer } from "@/infrastructure/container/server-container";
import { RoomPage } from "@/presentation/pages/room-page";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { code } = await params;
  const container = getServerContainer();
  const conversation = await container.useCases.getRoomConversation(
    { roomCode: code },
    {
      messageRepository: container.repositories.messageRepository,
      roomRepository: container.repositories.roomRepository,
    },
  );

  if (!conversation) {
    notFound();
  }

  return (
    <RoomPage
      initialMessages={conversation.messages}
      roomCode={conversation.room.code}
      roomId={conversation.room.id}
    />
  );
}
