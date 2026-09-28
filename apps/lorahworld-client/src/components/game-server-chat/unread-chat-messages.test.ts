import { describe, expect, test } from "bun:test";
import type { IChatMessage } from "@/stores/useChatStore";
import {
  countUnreadChatMessages,
  latestChatMessageId,
  resolveUnreadChatBadgeCount,
} from "./unread-chat-messages";

function message(id: number): IChatMessage {
  return { id, kind: "system", text: `message ${id}`, received_at: id };
}

describe("unread chat messages", () => {
  test("latestChatMessageId is 0 for an empty history", () => {
    expect(latestChatMessageId([])).toBe(0);
  });

  test("latestChatMessageId is the id of the newest message", () => {
    expect(latestChatMessageId([message(3), message(7), message(9)])).toBe(9);
  });

  test("counts only messages newer than the last read id", () => {
    const messages = [message(3), message(7), message(9)];
    expect(countUnreadChatMessages(messages, 0)).toBe(3);
    expect(countUnreadChatMessages(messages, 7)).toBe(1);
    expect(countUnreadChatMessages(messages, 9)).toBe(0);
    expect(countUnreadChatMessages(messages, 42)).toBe(0);
  });
});

describe("resolveUnreadChatBadgeCount", () => {
  const messages = [message(3), message(7), message(9)];

  test("badges the messages newer than the last read one", () => {
    expect(
      resolveUnreadChatBadgeCount({
        messages,
        lastReadMessageId: 3,
        open: false,
        chatVisibleOnPage: false,
      }),
    ).toBe(2);
  });

  test("badges nothing while the sheet is open", () => {
    expect(
      resolveUnreadChatBadgeCount({
        messages,
        lastReadMessageId: 0,
        open: true,
        chatVisibleOnPage: false,
      }),
    ).toBe(0);
  });

  test("badges nothing on a page that already shows the chat", () => {
    expect(
      resolveUnreadChatBadgeCount({
        messages,
        lastReadMessageId: 0,
        open: false,
        chatVisibleOnPage: true,
      }),
    ).toBe(0);
  });
});
