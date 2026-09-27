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
