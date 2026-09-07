"use client";

import {
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { cn } from "@schemavaults/ui";
import { CHAT_MESSAGE_MAX_LENGTH } from "@lorahworld/common/SocketEvents";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useChatStore, { type IChatMessage } from "@/stores/useChatStore";
import useChatOpenKeyBindings from "@/game/controls/useChatOpenKeyBindings";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import { runChatCommand } from "@/game/chat/chat-commands";

/** How long a message stays on screen while the chat input is closed. */
const MESSAGE_VISIBLE_MS = 10_000;
/** Fade-out duration at the end of a message's on-screen life. */
const MESSAGE_FADE_MS = 1_000;
/** Most recent messages shown while the chat input is closed. */
const CLOSED_HISTORY_LINES = 8;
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
        "w-fit max-w-full break-words rounded-sm bg-black/50 px-2 py-0.5 text-sm text-white",
        "transition-opacity duration-1000",
        fading ? "opacity-0" : "opacity-100",
      )}
    >
      {message.kind === "player" ? (
        <>
          <span className="font-semibold">{`<${message.character_name}>`}</span>{" "}
          {message.text}
        </>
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
  const router = useRouter();
  const messages = useChatStore((state) => state.messages);
  const open = useChatStore((state) => state.open);
  const draft = useChatStore((state) => state.draft);
  const closeChat = useChatStore((state) => state.closeChat);

  const [value, setValue] = useState<string>("");
  useEffect(() => {
    if (open) {
      setValue(draft);
    }
  }, [open, draft]);

  const now: number = useNowWhileMessagesFading(open, messages);

  function submit(): void {
    const text: string = value.trim();
    closeChat();
    if (!text) {
      return;
    }
    const addSystemMessage = (line: string): void => {
      useChatStore.getState().addSystemMessage(line);
    };
    const connection = connectionRef.current;
    if (!connection) {
      addSystemMessage("Not connected to the game server.");
      return;
    }
    if (text.startsWith("/")) {
      runChatCommand(text, {
        connection,
        uid,
        addSystemMessage,
        // Same exit as the lobby's disconnect button: drop the socket and
        // go back to the connect page
        disconnect: (): void => {
          connection.disconnect();
          router.push("/connect");
        },
      });
      return;
    }
    connection.sendChatMessage({ type: "sendChatMessage", message: text });
  }

  const visibleMessages: readonly IChatMessage[] = messages.slice(
    open ? -OPEN_HISTORY_LINES : -CLOSED_HISTORY_LINES,
  );

  return (
    <div
      aria-label="Chat"
      className="absolute bottom-20 left-3 z-10 flex w-full max-w-md flex-col gap-0.5 pointer-events-none"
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
          placeholder="Send a message… (/ for commands)"
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          value={value}
          onChange={(event): void => {
            setValue(event.target.value);
          }}
          onKeyDown={(event): void => {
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
