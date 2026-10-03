"use client";

import { useEffect, useState, type ReactElement } from "react";
import {
  Badge,
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@schemavaults/ui";
import { MessageSquare } from "lucide-react";
import useChatStore, { type IChatMessage } from "@/stores/useChatStore";
import GameServerChatPanel from "./GameServerChatPanel";
import {
  latestChatMessageId,
  resolveUnreadChatBadgeCount,
} from "./unread-chat-messages";

export interface GameServerChatSheetProps {
  /**
   * Whether the page behind the button already shows the server chat (the
   * lobby's chat panel). Messages arriving then are read as they come, so the
   * badge stays clear and nothing carries over as unread when the player
   * moves to a page without the panel.
   */
  chatVisibleOnPage?: boolean;
}

/**
 * The dashboard top bar's chat button: opens the server chat in a side sheet
 * from any lobby page, and counts the messages that arrived while it was
 * closed. Messages already in the history when the button mounts (e.g. read
 * in-game before coming back to the lobby) do not count as unread.
 */
export default function GameServerChatSheet({
  chatVisibleOnPage = false,
}: GameServerChatSheetProps): ReactElement {
  const messages: readonly IChatMessage[] = useChatStore(
    (state) => state.messages,
  );
  const [open, setOpen] = useState<boolean>(false);
  const [lastReadMessageId, setLastReadMessageId] = useState<number>(() =>
    latestChatMessageId(useChatStore.getState().messages),
  );

  // While the page shows the chat, every message is read on arrival.
  const newestMessageId: number = latestChatMessageId(messages);
  useEffect((): void => {
    if (chatVisibleOnPage) {
      setLastReadMessageId(newestMessageId);
    }
  }, [chatVisibleOnPage, newestMessageId]);

  const unread: number = resolveUnreadChatBadgeCount({
    messages,
    lastReadMessageId,
    open,
    chatVisibleOnPage,
  });

  function onOpenChange(next: boolean): void {
    setOpen(next);
    // Opening reads everything so far; closing marks what was on screen read.
    setLastReadMessageId(latestChatMessageId(useChatStore.getState().messages));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={
            unread > 0
              ? `Open server chat (${unread} unread)`
              : "Open server chat"
          }
          className="relative flex flex-row flex-nowrap items-center gap-2 hover:cursor-pointer"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="max-sm:hidden">Chat</span>
          {unread > 0 && (
            <Badge
              variant="destructive"
              className="absolute -right-2 -top-2 px-1.5 py-0 text-[10px] leading-4"
            >
              {unread > 99 ? "99+" : unread}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-4 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display tracking-wide">Server chat</SheetTitle>
          <SheetDescription>
            Everything said on the game server, live from the lobby.
          </SheetDescription>
        </SheetHeader>
        <GameServerChatPanel className="min-h-0 grow" />
      </SheetContent>
    </Sheet>
  );
}
