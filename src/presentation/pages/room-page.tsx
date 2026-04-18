"use client";

import { SendIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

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
  roomCode: string;
};

const previewMessages = [
  {
    id: "system-1",
    senderName: "System",
    body: "房間已建立。分享代碼讓其他人加入。",
    messageType: "system",
  },
  {
    id: "message-1",
    senderName: "Ming",
    body: "這裡之後會接上 Supabase Realtime。",
    messageType: "user",
  },
];

export function RoomPage({ roomCode }: RoomPageProps) {
  const [displayName] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }

    return window.localStorage.getItem("realtime-chat.display-name") ?? "";
  });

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
              {previewMessages.map((message) => (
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

            <form className="flex gap-2">
              <Input
                aria-label="Message"
                placeholder={
                  displayName
                    ? `${displayName}，輸入訊息...`
                    : "輸入訊息..."
                }
              />
              <Button aria-label="Send message" size="icon" type="submit">
                <SendIcon aria-hidden />
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
