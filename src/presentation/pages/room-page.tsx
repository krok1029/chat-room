"use client";

import { SendIcon, UsersIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { SyntheticEvent, useState, useTransition } from "react";

import { sendMessageAction } from "@/app/actions";
import type { MessageDto } from "@/application/dto/message-dto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type RoomPageProps = {
  initialMessages: MessageDto[];
  roomCode: string;
};

export function RoomPage({ initialMessages, roomCode }: RoomPageProps) {
  const router = useRouter();
  const [messageBody, setMessageBody] = useState("");
  const [error, setError] = useState("");
  const [isSendingMessage, startSendMessageTransition] = useTransition();

  async function sendMessage() {
    const result = await sendMessageAction({
      roomCode,
      senderName: getStoredDisplayName(),
      body: messageBody,
    });

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setMessageBody("");
    setError("");
    router.refresh();
  }

  function handleSendMessage(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const displayName = getStoredDisplayName();

    if (!displayName.trim()) {
      setError("請先回首頁輸入暱稱後再進入房間。");
      return;
    }

    if (!messageBody.trim()) {
      setError("請輸入訊息。");
      return;
    }

    setError("");
    startSendMessageTransition(() => {
      void sendMessage();
    });
  }

  return (
    <main className="min-h-dvh px-4 py-6 md:px-8">
      <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col gap-4">
        <Card className="bg-card/90">
          <CardHeader className="flex-row items-center justify-between">
            <div className="flex flex-col gap-2">
              <Badge className="w-fit" variant="secondary">
                Room {roomCode.toUpperCase()}
              </Badge>
              <CardTitle className="text-2xl">聊天室</CardTitle>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <UsersIcon aria-hidden />
              1 online
            </div>
          </CardHeader>
        </Card>

        <Card className="flex min-h-0 flex-1 flex-col bg-card/90">
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6">
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border bg-background/70 p-4">
              <article className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                <p className="text-xs opacity-75">System</p>
                <p>房間已建立。分享代碼讓其他人加入。</p>
              </article>

              {initialMessages.map((message) => (
                <article
                  className={
                    message.messageType === "system"
                      ? "rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground"
                      : "max-w-[80%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground"
                  }
                  key={message.id}
                >
                  <p className="text-xs opacity-75">{message.senderName}</p>
                  <p>{message.body}</p>
                </article>
              ))}
            </div>

            <form className="flex gap-2" onSubmit={handleSendMessage}>
              <Input
                aria-label="Message"
                disabled={isSendingMessage}
                maxLength={1000}
                onChange={(event) => {
                  setMessageBody(event.target.value);
                  setError("");
                }}
                placeholder="輸入訊息..."
                value={messageBody}
              />
              <Button
                aria-label="Send message"
                disabled={isSendingMessage}
                size="icon"
                type="submit"
              >
                <SendIcon aria-hidden />
              </Button>
            </form>

            {error ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function getStoredDisplayName() {
  return window.localStorage.getItem("realtime-chat.display-name") ?? "";
}
