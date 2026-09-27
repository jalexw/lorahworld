"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { Button, cn, Input, VisuallyHidden } from "@schemavaults/ui";
import { Send } from "lucide-react";
import { CHAT_MESSAGE_MAX_LENGTH } from "@lorahworld/common/SocketEvents";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useLeaveGameServer from "@/hooks/useLeaveGameServer";
import useChatStore, { type IChatMessage } from "@/stores/useChatStore";
import { submitChatInput } from "@/game/chat/submit-chat-input";
import { latestChatMessageId } from "./unread-chat-messages";
import ChatPanelMessageLine from "./ChatPanelMessageLine";

export interface GameServerChatPanelProps {
  className?: string;
  /**
   * Whether plain messages can be sent from here. The server only relays chat
   * from players who have joined a world, so the lobby leaves this `false`:
   * messages are read-only there while `/` commands still run.
   */
  canSendMessages?: boolean;
}

/**
 * The server chat as a panel for the lobby pages: the same history the
 * in-game overlay shows (one shared store, filled for as long as the socket
 * lives), a timestamp per line, and an input for commands — or for messages,
 * once in a world.
 */
export default function GameServerChatPanel({
  className,
  canSendMessages = false,
}: GameServerChatPanelProps): ReactElement {
  const messages: readonly IChatMessage[] = useChatStore(
    (state) => state.messages,
  );
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const leaveServer = useLeaveGameServer();
  const [value, setValue] = useState<string>("");
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the newest line in view as messages arrive.
  const newestMessageId: number = latestChatMessageId(messages);
  useEffect((): void => {
    const list = listRef.current;
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [newestMessageId]);

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const text: string = value;
    setValue("");
    submitChatInput(text, {
      connection: connectionRef.current,
      uid,
      addSystemMessage: (line: string): void => {
        useChatStore.getState().addSystemMessage(line);
      },
      disconnect: leaveServer,
      canSendMessages,
    });
  }

  return (
    <section
      aria-label="Server chat"
      className={cn(
        "flex min-h-0 flex-col rounded-md border border-border bg-card",
        className,
      )}
    >
      <header className="flex shrink-0 flex-row flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-3 py-2">
        <h3 className="font-medium">Server chat</h3>
        <p className="text-xs text-muted-foreground">
          {canSendMessages
            ? "Type / for a command."
            : "Join the game to send messages. Type / for a command."}
        </p>
      </header>
      <ul
        ref={listRef}
        aria-live="polite"
        className="flex min-h-0 grow flex-col gap-1 overflow-y-auto px-3 py-2"
      >
        {messages.length === 0 ? (
          <li className="text-sm italic text-muted-foreground">
            Nothing has been said yet.
          </li>
        ) : (
          messages.map(
            (message: IChatMessage): ReactElement => (
              <ChatPanelMessageLine
                key={message.id}
                message={message}
                isSelf={message.uid === uid}
              />
            ),
          )
        )}
      </ul>
      <form
        onSubmit={onSubmit}
        className="flex shrink-0 flex-row items-center gap-2 border-t p-2"
      >
        <Input
          type="text"
          aria-label="Chat message"
          placeholder={
            canSendMessages
              ? "Send a message… (/ for commands)"
              : "Run a command… (/help)"
          }
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          autoComplete="off"
          value={value}
          onChange={(event): void => {
            setValue(event.target.value);
          }}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="shrink-0 hover:cursor-pointer"
          disabled={value.trim().length === 0}
        >
          <Send className="h-4 w-4" />
          <VisuallyHidden>Send</VisuallyHidden>
        </Button>
      </form>
    </section>
  );
}
