import { getServerContainer } from "@/infrastructure/container/server-container";
import { RoomPage, RoomStatePage } from "@/presentation/pages/room-page";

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

  if (conversation.state === "missing") {
    return (
      <RoomStatePage
        actionHref="/"
        actionLabel="返回首頁"
        description="請檢查房間代碼或重新建立一個新房間。"
        title="找不到這個房間"
      />
    );
  }

  if (conversation.state === "expired") {
    return (
      <RoomStatePage
        actionHref="/"
        actionLabel="建立新房間"
        description="這個房間已經失效。回到首頁後可以重新建立或加入其他房間。"
        title="房間已過期"
      />
    );
  }

  return (
    <RoomPage
      initialMessages={conversation.messages}
      roomCode={conversation.room.code}
      roomId={conversation.room.id}
    />
  );
}
