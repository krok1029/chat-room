"use client";

import { SendIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import {
  MutableRefObject,
  SyntheticEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import { sendMessageAction } from "@/app/actions";
import type { MessageDto } from "@/application/dto/message-dto";
import type { PresenceParticipant } from "@/application/ports/presence-gateway";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { assertValidSenderName } from "@/domain/entities/message";
import { SupabasePresenceGateway } from "@/infrastructure/realtime/supabase-presence-gateway";
import { subscribeToRoomMessages } from "@/infrastructure/realtime/supabase-message-realtime-client";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";

type RoomPageProps = {
  initialMessages: MessageDto[];
  roomCode: string;
  roomId: string;
};

const CHAT_PANEL_HEIGHT_CLASS =
  "h-[min(70dvh,42rem)] min-h-[26rem] md:min-h-[32rem]";
const OWN_MESSAGE_CLASS_NAME =
  "ml-auto max-w-[80%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground";
const OTHER_MESSAGE_CLASS_NAME =
  "max-w-[80%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground";
const SYSTEM_MESSAGE_CLASS_NAME =
  "rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground";
const MESSAGE_BODY_CLASS_NAME =
  "whitespace-pre-wrap break-words [overflow-wrap:anywhere]";
const MESSAGE_INPUT_PLACEHOLDER = "輸入訊息...";
const SCROLL_BOTTOM_THRESHOLD = 80;
const DISPLAY_NAME_STORAGE_KEY = "realtime-chat.display-name";
const DISPLAY_NAME_SYNC_EVENT = "realtime-chat:display-name-change";
const ROOM_EVENT_ENDPOINT = "/api/room-events";
const RAPID_MESSAGE_DEDUPE_WINDOW_MS = 1500;
const MESSAGE_TIME_FORMATTER = new Intl.DateTimeFormat("zh-TW", {
  hour: "2-digit",
  minute: "2-digit",
});

export function RoomPage({
  initialMessages,
  roomCode,
  roomId,
}: RoomPageProps) {
  const messageInputRef = useRef<HTMLInputElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottomRef = useRef(true);
  const isOwnMessagePendingRef = useRef(false);
  const isMessageSubmissionLockedRef = useRef(false);
  const lastSubmittedMessageRef = useRef<{
    body: string;
    sentAt: number;
  } | null>(null);
  const shouldFocusMessageInputRef = useRef(false);
  const hasLoggedInitialJoinEventRef = useRef(false);
  const previousParticipantsRef = useRef<Map<string, PresenceParticipant>>(new Map());
  const [messages, setMessages] = useState(initialMessages);
  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineMembers, setOnlineMembers] = useState<string[]>([]);
  const displayName = useStoredDisplayName();
  const [displayNameDraft, setDisplayNameDraft] = useState("");
  const [displayNameError, setDisplayNameError] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [error, setError] = useState("");
  const [isSendingMessage, startSendMessageTransition] = useTransition();

  function scrollToBottom() {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }

  function handleMessageListScroll() {
    if (!messageListRef.current) {
      return;
    }

    shouldStickToBottomRef.current = isNearBottom(messageListRef.current);
  }

  useEffect(() => {
    scrollToBottom();
  }, []);

  useEffect(() => {
    if (!displayName.trim()) {
      return;
    }

    return subscribeToRoomMessages({
      roomId,
      onMessage: (message) => {
        setMessages((currentMessages) =>
          appendMessageIfMissing(currentMessages, message),
        );
      },
    });
  }, [displayName, roomId]);

  useEffect(() => {
    if (!displayName.trim()) {
      return;
    }

    let unsubscribe = () => {};

    try {
      const presenceGateway = new SupabasePresenceGateway(
        createSupabaseBrowserClient(),
      );

      unsubscribe = presenceGateway.subscribe(roomCode, (state) => {
        setOnlineCount(state.onlineCount);
        setOnlineMembers(state.onlineMembers);
        void syncRoomEvents({
          currentParticipants: state.participants,
          roomCode,
          selfParticipantKey: state.selfParticipantKey,
          previousParticipantsRef,
          hasLoggedInitialJoinEventRef,
        }).catch((error) => {
          console.warn(error);
        });
      });
    } catch (error) {
      console.warn(error);
    }

    return unsubscribe;
  }, [displayName, roomCode]);

  useEffect(() => {
    if (!messageListRef.current) {
      return;
    }

    if (!shouldStickToBottomRef.current && !isOwnMessagePendingRef.current) {
      return;
    }

    scrollToBottom();
    isOwnMessagePendingRef.current = false;
  }, [messages]);

  useEffect(() => {
    if (isSendingMessage || !shouldFocusMessageInputRef.current) {
      return;
    }

    messageInputRef.current?.focus();
    shouldFocusMessageInputRef.current = false;
  }, [isSendingMessage]);

  async function sendMessage() {
    try {
      const result = await sendMessageAction({
        roomCode,
        senderName: displayName,
        body: messageBody,
      });

      if (!result.ok) {
        setError(result.error);
        lastSubmittedMessageRef.current = null;
        return;
      }

      setMessageBody("");
      setError("");
      isOwnMessagePendingRef.current = true;
      shouldFocusMessageInputRef.current = true;
    } finally {
      isMessageSubmissionLockedRef.current = false;
    }
  }

  function handleComposerChange(event: SyntheticEvent<HTMLInputElement>) {
    setMessageBody(event.currentTarget.value);
    setError("");
  }

  function handleDisplayNameChange(event: SyntheticEvent<HTMLInputElement>) {
    setDisplayNameDraft(event.currentTarget.value);
    setDisplayNameError("");
  }

  function handleSaveDisplayName(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      persistDisplayName(displayNameDraft);
      setDisplayNameDraft("");
      setDisplayNameError("");
    } catch {
      setDisplayNameError(
        displayNameDraft.trim() ? "暱稱最多 32 個字。" : "請先輸入暱稱。",
      );
    }
  }

  function handleSendMessage(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedBody = messageBody.trim();

    if (!displayName.trim()) {
      setError("請先回首頁輸入暱稱後再進入房間。");
      return;
    }

    if (!trimmedBody) {
      setError("請輸入訊息。");
      return;
    }

    if (
      isSendingMessage ||
      isMessageSubmissionLockedRef.current ||
      isDuplicateRapidSubmission(trimmedBody, lastSubmittedMessageRef.current)
    ) {
      return;
    }

    setError("");
    isMessageSubmissionLockedRef.current = true;
    lastSubmittedMessageRef.current = {
      body: trimmedBody,
      sentAt: Date.now(),
    };
    startSendMessageTransition(() => {
      void sendMessage();
    });
  }

  if (!displayName.trim()) {
    return (
      <main className="min-h-dvh px-4 py-6 md:px-8">
        <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-2xl flex-col justify-center gap-4">
          <Card className="bg-card/90">
            <CardHeader>
              <Badge className="w-fit" variant="secondary">
                Room {roomCode.toUpperCase()}
              </Badge>
              <CardTitle className="text-2xl">先輸入暱稱才能進入房間</CardTitle>
              <CardDescription>
                你是直接用房間連結進來的。先設定暱稱，聊天室才會開始追蹤 presence 並允許你送訊息。
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <form className="flex flex-col gap-3" onSubmit={handleSaveDisplayName}>
                <Input
                  aria-label="Display name"
                  autoFocus
                  maxLength={32}
                  onChange={handleDisplayNameChange}
                  placeholder="例如：Ming"
                  value={displayNameDraft}
                />
                <div className="flex gap-2">
                  <Button type="submit">進入聊天室</Button>
                  <Button asChild type="button" variant="outline">
                    <Link href="/">返回首頁</Link>
                  </Button>
                </div>
              </form>

              {displayNameError ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {displayNameError}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-dvh px-4 py-6 md:px-8">
      <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col gap-4">
        <Card className="bg-card/90">
          <CardHeader className="gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-2">
              <Badge className="w-fit" variant="secondary">
                Room {roomCode.toUpperCase()}
              </Badge>
              <CardTitle className="text-2xl">聊天室</CardTitle>
              {onlineMembers.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {onlineMembers.map((member, index) => (
                    <Badge
                      className="bg-background/70 text-foreground"
                      key={`${member}-${index}`}
                      variant="outline"
                    >
                      {member}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground md:pt-1">
              <UsersIcon aria-hidden />
              {onlineCount} online
            </div>
          </CardHeader>
        </Card>

        <Card className={`flex flex-col bg-card/90 ${CHAT_PANEL_HEIGHT_CLASS}`}>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6">
            <div
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border bg-background/70 p-4"
              onScroll={handleMessageListScroll}
              ref={messageListRef}
            >
              {messages.length === 0 ? (
                <article className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
                  還沒有訊息。傳送第一則訊息開始聊天。
                </article>
              ) : (
                messages.map((message) => {
                  return (
                    <article
                      className={getMessageClassName(message, displayName)}
                      key={message.id}
                    >
                      <div className="mb-1 flex items-center gap-2 text-xs opacity-75">
                        <p>{message.senderName}</p>
                        <MessageTimestamp timestamp={message.createdAt} />
                      </div>
                      <p className={MESSAGE_BODY_CLASS_NAME}>
                        {normalizeMessageBody(message.body)}
                      </p>
                    </article>
                  );
                })
              )}
            </div>

            <form className="flex gap-2" onSubmit={handleSendMessage}>
              <Input
                aria-label="Message"
                disabled={isSendingMessage}
                maxLength={1000}
                onChange={handleComposerChange}
                placeholder={MESSAGE_INPUT_PLACEHOLDER}
                ref={messageInputRef}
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

type RoomStatePageProps = {
  actionHref: string;
  actionLabel: string;
  description: string;
  title: string;
};

export function RoomStatePage({
  actionHref,
  actionLabel,
  description,
  title,
}: RoomStatePageProps) {
  return (
    <main className="min-h-dvh px-4 py-6 md:px-8">
      <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-2xl flex-col justify-center gap-4">
        <Card className="bg-card/90">
          <CardHeader>
            <CardTitle className="text-2xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function MessageTimestamp({ timestamp }: { timestamp: string }) {
  return (
    <time dateTime={timestamp} suppressHydrationWarning>
      {formatMessageTimestamp(timestamp)}
    </time>
  );
}

function getStoredDisplayName() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? "";
}

function persistDisplayName(displayName: string) {
  const nextDisplayName = assertValidSenderName(displayName);

  window.localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, nextDisplayName);
  window.dispatchEvent(new Event(DISPLAY_NAME_SYNC_EVENT));
}

function formatMessageTimestamp(timestamp: string) {
  return MESSAGE_TIME_FORMATTER.format(new Date(timestamp));
}

function normalizeMessageBody(body: string) {
  return body
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .replaceAll("\t", "  ")
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function isDuplicateRapidSubmission(
  nextBody: string,
  lastSubmittedMessage: {
    body: string;
    sentAt: number;
  } | null,
) {
  if (!lastSubmittedMessage) {
    return false;
  }

  return (
    lastSubmittedMessage.body === nextBody &&
    Date.now() - lastSubmittedMessage.sentAt < RAPID_MESSAGE_DEDUPE_WINDOW_MS
  );
}

function subscribeToStoredDisplayName(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorageChange = (event: StorageEvent) => {
    if (event.key !== DISPLAY_NAME_STORAGE_KEY) {
      return;
    }

    onStoreChange();
  };

  const handleDisplayNameChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorageChange);
  window.addEventListener(DISPLAY_NAME_SYNC_EVENT, handleDisplayNameChange);

  return () => {
    window.removeEventListener("storage", handleStorageChange);
    window.removeEventListener(DISPLAY_NAME_SYNC_EVENT, handleDisplayNameChange);
  };
}

function getStoredDisplayNameServerSnapshot() {
  return "";
}

function useStoredDisplayName() {
  return useSyncExternalStore(
    subscribeToStoredDisplayName,
    getStoredDisplayName,
    getStoredDisplayNameServerSnapshot,
  );
}

function isNearBottom(element: HTMLDivElement) {
  return (
    element.scrollHeight - element.scrollTop - element.clientHeight <=
    SCROLL_BOTTOM_THRESHOLD
  );
}

function appendMessageIfMissing(
  currentMessages: MessageDto[],
  nextMessage: MessageDto,
) {
  if (currentMessages.some((message) => message.id === nextMessage.id)) {
    return currentMessages;
  }

  return [...currentMessages, nextMessage];
}

function isOwnMessage(message: MessageDto, displayName: string) {
  if (message.messageType === "system") {
    return false;
  }

  return message.senderName.trim() === displayName.trim();
}

function getMessageClassName(message: MessageDto, displayName: string) {
  if (message.messageType === "system") {
    return SYSTEM_MESSAGE_CLASS_NAME;
  }

  return isOwnMessage(message, displayName)
    ? OWN_MESSAGE_CLASS_NAME
    : OTHER_MESSAGE_CLASS_NAME;
}

async function syncRoomEvents(input: {
  currentParticipants: PresenceParticipant[];
  roomCode: string;
  selfParticipantKey: string | null;
  previousParticipantsRef: MutableRefObject<Map<string, PresenceParticipant>>;
  hasLoggedInitialJoinEventRef: MutableRefObject<boolean>;
}) {
  const previousParticipants = input.previousParticipantsRef.current;
  const currentParticipants = new Map(
    input.currentParticipants.map((participant) => [participant.key, participant]),
  );

  if (previousParticipants.size === 0) {
    input.previousParticipantsRef.current = currentParticipants;

    if (
      !input.hasLoggedInitialJoinEventRef.current &&
      currentParticipants.size === 1 &&
      input.selfParticipantKey
    ) {
      input.hasLoggedInitialJoinEventRef.current = true;
      await postRoomEvent({
        roomCode: input.roomCode,
        participantName: currentParticipants.get(input.selfParticipantKey)?.displayName ?? "",
        eventType: "join",
      });
    }

    return;
  }

  const addedParticipants = [...currentParticipants.entries()]
    .filter(([key]) => !previousParticipants.has(key))
    .map(([, participant]) => participant);
  const removedParticipants = [...previousParticipants.entries()]
    .filter(([key]) => !currentParticipants.has(key))
    .map(([, participant]) => participant);

  input.previousParticipantsRef.current = currentParticipants;

  // Do not emit a leave event after the room is empty; no active participant can see it.
  if (currentParticipants.size === 0) {
    return;
  }

  if (!input.selfParticipantKey) {
    return;
  }

  const leaderKey = [...currentParticipants.keys()].sort()[0];

  if (input.selfParticipantKey !== leaderKey) {
    return;
  }

  for (const participant of addedParticipants) {
    await postRoomEvent({
      roomCode: input.roomCode,
      participantName: participant.displayName,
      eventType: "join",
    });
  }

  for (const participant of removedParticipants) {
    await postRoomEvent({
      roomCode: input.roomCode,
      participantName: participant.displayName,
      eventType: "leave",
    });
  }
}

async function postRoomEvent(input: {
  eventType: "join" | "leave";
  participantName: string;
  roomCode: string;
}) {
  if (!input.participantName.trim()) {
    return;
  }

  const response = await fetch(ROOM_EVENT_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(`Failed to post room event: ${input.eventType}`);
  }
}
