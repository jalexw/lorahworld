"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  PARTY_MESSAGE_PREFIX,
  SERVER_MESSAGE_PREFIX,
  type IChatMessage,
} from "@/stores/useChatStore";
import ChatCommandHelpTable from "./ChatCommandHelpTable";
import { formatWhisperPrefix } from "@/game/chat/whispers";

function formatChatTimestamp(receivedAt: number): string {
  return new Date(receivedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export interface ChatPanelMessageLineProps {
  message: IChatMessage;
  /** Whether the local player sent it, to pick their own lines out. */
  isSelf: boolean;
}

/**
 * One line of the lobby's chat panel: a timestamp, then the message (or, for
 * /help, the command reference table).
 */
export default function ChatPanelMessageLine({
  message,
  isSelf,
}: ChatPanelMessageLineProps): ReactElement {
  return (
    <li className="flex flex-row items-baseline gap-2 text-sm">
      <time
        dateTime={new Date(message.received_at).toISOString()}
        className="shrink-0 font-mono text-xs text-muted-foreground"
      >
        {formatChatTimestamp(message.received_at)}
      </time>
      {message.kind === "command_help" ? (
        <ChatCommandHelpTable
          className="min-w-0 grow"
          caption={message.text}
          commands={message.commands ?? []}
          tone="panel"
        />
      ) : message.kind === "server" ? (
        <p className="min-w-0 break-words">
          <span className="font-semibold text-amber-600 dark:text-amber-400">
            {SERVER_MESSAGE_PREFIX}
          </span>{" "}
          {message.text}
        </p>
      ) : message.kind === "player" ? (
        <p className="min-w-0 break-words">
          <span className={cn("font-semibold", isSelf && "text-primary")}>
            {`<${message.character_name}>`}
          </span>{" "}
          {message.text}
        </p>
      ) : message.kind === "whisper" && message.whisper_party && message.whisper_direction ? (
        <p className="min-w-0 break-words text-fuchsia-700 dark:text-fuchsia-300">
          <span className="font-semibold">
            {formatWhisperPrefix(message.whisper_direction, message.whisper_party)}
          </span>{" "}
          {message.text}
        </p>
      ) : message.kind === "emote" ? (
        <p className="min-w-0 break-words italic text-sky-700 dark:text-sky-300">
          {`* ${message.character_name} ${message.text}`}
        </p>
      ) : message.kind === "party" ? (
        <p className="min-w-0 break-words text-emerald-700 dark:text-emerald-300">
          <span className={cn("font-semibold", isSelf && "text-primary")}>
            {`${PARTY_MESSAGE_PREFIX} ${message.character_name}:`}
          </span>{" "}
          {message.text}
        </p>
      ) : message.kind === "party_notice" ? (
        <p className="min-w-0 break-words italic text-emerald-700 dark:text-emerald-300">
          <span className="font-semibold not-italic">{PARTY_MESSAGE_PREFIX}</span> {message.text}
        </p>
      ) : (
        <p className="min-w-0 break-words italic text-muted-foreground">
          {message.text}
        </p>
      )}
    </li>
  );
}
