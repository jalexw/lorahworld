import type { IChatMessage } from "@/stores/useChatStore";

/** Id of the newest message in the history, or 0 when there is none. */
export function latestChatMessageId(
  messages: readonly IChatMessage[],
): number {
  return messages.at(-1)?.id ?? 0;
}

/**
 * How many messages arrived after the one the reader last saw. Message ids
 * only ever grow, so "newer" is "a larger id"; the count is capped by the
 * store's history limit, which is what the badge can show anyway.
 */
export function countUnreadChatMessages(
  messages: readonly IChatMessage[],
  lastReadMessageId: number,
): number {
  let count: number = 0;
  for (const message of messages) {
    if (message.id > lastReadMessageId) {
      count += 1;
    }
  }
  return count;
}

export interface UnreadChatBadgeInput {
  messages: readonly IChatMessage[];
  lastReadMessageId: number;
  /** The chat sheet is open, so everything is being read. */
  open: boolean;
  /**
   * The page already shows the chat (the lobby's chat panel), so nothing that
   * arrives while the player is there can be unread.
   */
  chatVisibleOnPage: boolean;
}

/**
 * What the top bar's chat button badges: nothing while the chat is on screen
 * one way or another, otherwise the messages newer than the last one read.
 */
export function resolveUnreadChatBadgeCount({
  messages,
  lastReadMessageId,
  open,
  chatVisibleOnPage,
}: UnreadChatBadgeInput): number {
  if (open || chatVisibleOnPage) {
    return 0;
  }
  return countUnreadChatMessages(messages, lastReadMessageId);
}
