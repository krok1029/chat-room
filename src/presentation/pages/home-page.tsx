"use client";

import { ArrowRightIcon, MessageCircleIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { SyntheticEvent, useState, useTransition } from "react";

import { createRoomAction } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { prepareJoinRoom } from "@/application/use-cases/prepare-join-room";
import { assertValidSenderName } from "@/domain/entities/message";
import { DomainError } from "@/domain/errors/domain-error";

export function HomePage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [isCreatingRoom, startCreateRoomTransition] = useTransition();

  function persistDisplayName() {
    window.localStorage.setItem(
      "realtime-chat.display-name",
      assertValidSenderName(displayName),
    );
  }

  function validateDisplayName() {
    try {
      assertValidSenderName(displayName);
      return true;
    } catch (caughtError) {
      if (caughtError instanceof DomainError) {
        setError(displayName.trim() ? "暱稱最多 32 個字。" : "請先輸入暱稱。");
        return false;
      }

      throw caughtError;
    }
  }

  function getJoinedRoomCode() {
    if (!roomCode.trim()) {
      setError("請輸入房間代碼。");
      return null;
    }

    try {
      return prepareJoinRoom({ roomCode }).roomCode;
    } catch (caughtError) {
      if (caughtError instanceof DomainError) {
        setError("房間代碼格式不正確。");
        return null;
      }

      throw caughtError;
    }
  }

  async function createRoomAndNavigate() {
    const result = await createRoomAction();

    if (!result.ok) {
      setError(result.error);
      return;
    }

    persistDisplayName();
    router.push(`/room/${result.roomCode}`);
  }

  function handleCreateRoom(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validateDisplayName()) {
      return;
    }

    setError("");
    startCreateRoomTransition(() => {
      void createRoomAndNavigate();
    });
  }

  function handleJoinRoom(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validateDisplayName()) {
      return;
    }

    const joinedRoomCode = getJoinedRoomCode();

    if (!joinedRoomCode) {
      return;
    }

    persistDisplayName();
    router.push(`/room/${joinedRoomCode}`);
  }

  return (
    <main className="min-h-dvh px-6 py-10">
      <section className="mx-auto grid min-h-[calc(100dvh-5rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-8">
          <Badge className="w-fit" variant="secondary">
            Temporary realtime rooms
          </Badge>
          <div className="flex flex-col gap-5">
            <h1 className="max-w-3xl text-5xl font-bold tracking-tight text-foreground md:text-7xl">
              開一個房間，立刻開始聊天。
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground">
              不登入、不安裝 app，只用房間代碼或分享連結加入。這是
              realtime chat MVP 的第一版骨架。
            </p>
          </div>
          <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
            <div className="rounded-xl border bg-card/70 p-4">
              Temporary room
            </div>
            <div className="rounded-xl border bg-card/70 p-4">
              Anonymous display name
            </div>
            <div className="rounded-xl border bg-card/70 p-4">
              Room code sharing
            </div>
          </div>
        </div>

        <Card className="bg-card/90 shadow-xl">
          <CardHeader>
            <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <MessageCircleIcon aria-hidden />
            </div>
            <CardTitle className="text-2xl">進入聊天室</CardTitle>
            <CardDescription>
              先輸入暱稱，再建立新房間或加入既有房間。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="display-name">暱稱</FieldLabel>
                <Input
                  id="display-name"
                  maxLength={32}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    setError("");
                  }}
                  placeholder="例如：Ming"
                  value={displayName}
                />
                <FieldDescription>最多 32 個字，MVP 不需要登入。</FieldDescription>
              </Field>
            </FieldGroup>

            <form className="flex flex-col gap-3" onSubmit={handleCreateRoom}>
              <Button disabled={isCreatingRoom} type="submit">
                <PlusIcon data-icon="inline-start" />
                {isCreatingRoom ? "建立中..." : "建立新房間"}
              </Button>
            </form>

            <form className="flex flex-col gap-3" onSubmit={handleJoinRoom}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="room-code">房間代碼</FieldLabel>
                  <Input
                    id="room-code"
                    maxLength={12}
                    onChange={(event) => {
                      setRoomCode(event.target.value);
                      setError("");
                    }}
                    placeholder="例如：A1B2C3"
                    value={roomCode}
                  />
                </Field>
              </FieldGroup>
              <Button type="submit" variant="outline">
                加入房間
                <ArrowRightIcon data-icon="inline-end" />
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
