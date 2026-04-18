import { RoomPage } from "@/presentation/pages/room-page";

type PageProps = {
  params: Promise<{
    code: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { code } = await params;

  return <RoomPage roomCode={code} />;
}
