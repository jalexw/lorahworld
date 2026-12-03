"use client";

import {
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@schemavaults/ui";
import { CHAT_MESSAGE_MAX_LENGTH } from "@lorahworld/common/SocketEvents";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useIsActiveUserAdmin from "@/hooks/useIsActiveUserAdmin";
import useChatStore, {
  PARTY_MESSAGE_PREFIX,
  SERVER_MESSAGE_PREFIX,
  type IChatMessage,
} from "@/stores/useChatStore";
import useChatOpenKeyBindings from "@/game/controls/useChatOpenKeyBindings";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useLeaveGameServer from "@/hooks/useLeaveGameServer";
import { submitChatInput } from "@/game/chat/submit-chat-input";
import { chatStoreOutput } from "@/game/chat/chat-store-output";
import ChatCommandHelpTable from "@/components/game-server-chat/ChatCommandHelpTable";
import { formatWhisperPrefix } from "@/game/chat/whispers";
import useChatNameCompletion from "@/game/chat/useChatNameCompletion";

/** How long a message stays on screen while the chat input is closed. */
const MESSAGE_VISIBLE_MS = 10_000;
/** Fade-out duration at the end of a message's on-screen life. */
const MESSAGE_FADE_MS = 1_000;
/** Most recent messages shown while the chat input is closed. */
const CLOSED_HISTORY_LINES = 8;
/** The same on a touch screen, where the chat shares a short screen with the controls. */
const CLOSED_HISTORY_LINES_TOUCH = 4;
/** Most recent messages shown while the chat input is open. */
const OPEN_HISTORY_LINES = 20;

/**
 * Re-render on a coarse clock while the chat is closed and recent messages
 * are on screen, so they can fade out and disappear.
 */
function useNowWhileMessagesFading(
  open: boolean,
  messages: readonly IChatMessage[],
): number {
  const [now, setNow] = useState<number>(() => Date.now());
  const newestReceivedAt: number = messages.at(-1)?.received_at ?? 0;

  useEffect(() => {
    if (open || !newestReceivedAt) {
      return;
    }
    setNow(Date.now());
    const newestExpiresAt: number = newestReceivedAt + MESSAGE_VISIBLE_MS;
    const interval = setInterval((): void => {
      const time: number = Date.now();
      setNow(time);
      if (time > newestExpiresAt) {
        clearInterval(interval);
      }
    }, 500);
    return () => {
      clearInterval(interval);
    };
  }, [open, newestReceivedAt]);

  return now;
}

function ChatMessageLine({
  message,
  now,
  open,
}: {
  message: IChatMessage;
  now: number;
  open: boolean;
}): ReactNode {
  const age: number = now - message.received_at;
  if (!open && age > MESSAGE_VISIBLE_MS) {
    return null;
  }
  const fading: boolean = !open && age > MESSAGE_VISIBLE_MS - MESSAGE_FADE_MS;

  return (
    <div
      className={cn(
        "max-w-full break-words rounded-sm bg-black/50 px-2 py-0.5 text-sm text-white",
        // The /help table takes the chat's full width (lines hug their text)
        // and scrolls rather than running off the top of a short screen —
        // scrollable while the chat is open and the pointer is free.
        message.kind === "command_help"
          ? cn(
              "w-full overflow-y-auto py-1 max-h-[calc(100vh-12rem)]",
              open && "pointer-events-auto",
            )
          : "w-fit",
        "transition-opacity duration-1000",
        fading ? "opacity-0" : "opacity-100",
      )}
    >
      {message.kind === "command_help" ? (
        <ChatCommandHelpTable
          caption={message.text}
          commands={message.commands ?? []}
          tone="overlay"
        />
      ) : message.kind === "server" ? (
        <>
          <span className="font-semibold text-orange-400">
            {SERVER_MESSAGE_PREFIX}
          </span>{" "}
          {message.text}
        </>
      ) : message.kind === "player" ? (
        <>
          <span className="font-semibold">{`<${message.character_name}>`}</span>{" "}
          {message.text}
        </>
      ) : message.kind === "whisper" && message.whisper_party && message.whisper_direction ? (
        <span className="text-fuchsia-200">
          <span className="font-semibold text-fuchsia-300">
            {formatWhisperPrefix(message.whisper_direction, message.whisper_party)}
          </span>{" "}
          {message.text}
        </span>
      ) : message.kind === "emote" ? (
        <span className="italic text-sky-200">
          {`* ${message.character_name} ${message.text}`}
        </span>
      ) : message.kind === "party" ? (
        <span className="text-emerald-100">
          <span className="font-semibold text-emerald-300">
            {`${PARTY_MESSAGE_PREFIX} ${message.character_name}:`}
          </span>{" "}
          {message.text}
        </span>
      ) : message.kind === "party_notice" ? (
        <span className="italic text-emerald-200">
          <span className="font-semibold not-italic text-emerald-300">{PARTY_MESSAGE_PREFIX}</span>{" "}
          {message.text}
        </span>
      ) : (
        <span className="italic text-yellow-200">{message.text}</span>
      )}
    </div>
  );
}

/**
 * Minecraft-style chat pinned to the bottom-left of the screen. Recent
 * messages fade out after a few seconds; pressing T or Enter (or / for a
 * command) opens the input, Enter sends, and Esc closes. Slash inputs run client-side
 * commands (e.g. /ping) instead of being broadcast.
 */
export function ChatOverlay(): ReactElement {
  useChatOpenKeyBindings();

  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  // Decides what /help lists; unknown (null) reads as not an admin.
  const isAdmin: boolean = useIsActiveUserAdmin() === true;
  const leaveServer = useLeaveGameServer();
  const messages = useChatStore((state) => state.messages);
  const open = useChatStore((state) => state.open);
  const draft = useChatStore((state) => state.draft);
  const closeChat = useChatStore((state) => state.closeChat);
  // Beside the touch controls' stick rather than under it, and shorter
  const touch: boolean = useTouchControlsStore((state) => state.enabled);

  const [value, setValue] = useState<string>("");
  useEffect(() => {
    if (open) {
      setValue(draft);
    }
  }, [open, draft]);

  const now: number = useNowWhileMessagesFading(open, messages);
  // Tab completes a player's name (for /msg, or just to mention them)
  const completeName = useChatNameCompletion(value, setValue);

  function submit(): void {
    closeChat();
    submitChatInput(value, {
      connection: connectionRef.current,
      uid,
      isAdmin,
      ...chatStoreOutput(),
      // Same exit as the sidebar's "Leave Server" button: drop the socket
      // and go back to the connect page.
      disconnect: leaveServer,
      // In-game, the player has joined a world, so the server relays chat.
      canSendMessages: true,
    });
  }

  const visibleMessages: readonly IChatMessage[] = messages.slice(
    open
      ? -OPEN_HISTORY_LINES
      : touch
        ? -CLOSED_HISTORY_LINES_TOUCH
        : -CLOSED_HISTORY_LINES,
  );

  return (
    <div
      aria-label="Chat"
      className={cn(
        "absolute z-10 flex w-full flex-col gap-0.5 pointer-events-none",
        touch
          ? "bottom-[max(14.5rem,calc(env(safe-area-inset-bottom)+14.5rem))] left-[max(0.75rem,env(safe-area-inset-left))] max-w-[min(28rem,55vw)]"
          : "bottom-20 left-3 max-w-md",
      )}
    >
      {visibleMessages.map((message) => (
        <ChatMessageLine
          key={message.id}
          message={message}
          now={now}
          open={open}
        />
      ))}
      {open && (
        <input
          type="text"
          autoFocus
          aria-label="Chat message"
          placeholder="Send a message… (/ for commands, Tab completes a name)"
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          value={value}
          onChange={(event): void => {
            setValue(event.target.value);
          }}
          onKeyDown={(event): void => {
            if (completeName(event)) {
              event.stopPropagation();
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            } else if (event.key === "Escape") {
              event.preventDefault();
              closeChat();
            }
            // Keep game key bindings (movement, menu, hotbar) from reacting
            // to chat typing.
            event.stopPropagation();
          }}
          onBlur={(): void => {
            // Clicking back into the game leaves the chat.
            closeChat();
          }}
          className={cn(
            "pointer-events-auto mt-1 w-full rounded-sm border border-white/20 bg-black/60",
            "px-2 py-1 text-sm text-white outline-none placeholder:text-white/40",
          )}
        />
      )}
    </div>
  );
}

export default ChatOverlay;
