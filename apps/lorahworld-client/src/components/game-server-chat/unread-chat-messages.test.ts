import { describe, expect, test } from "bun:test";
import type { IChatMessage } from "@/stores/useChatStore";
import {
  countUnreadChatMessages,
  latestChatMessageId,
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
