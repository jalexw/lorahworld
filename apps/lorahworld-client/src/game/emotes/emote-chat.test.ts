import { describe, expect, test } from "bun:test";
import { EMOTE_CHAT_RANGE, isEmoteWithinChatRange } from "./emote-chat";

describe("isEmoteWithinChatRange", () => {
  test("your own emote is always in your chat", () => {
    expect(isEmoteWithinChatRange("me", "me", null, null)).toBe(true);
  });

  test("someone else's within sight is", () => {
    expect(isEmoteWithinChatRange("wren", "me", [10, 0, 10], [0, 0, 0])).toBe(true);
    expect(isEmoteWithinChatRange("wren", "me", [EMOTE_CHAT_RANGE, 0, 0], [0, 0, 0])).toBe(true);
  });

  test("not across the world, nor where either of you is unknown", () => {
    expect(isEmoteWithinChatRange("wren", "me", [EMOTE_CHAT_RANGE + 1, 0, 0], [0, 0, 0])).toBe(false);
    expect(isEmoteWithinChatRange("wren", "me", null, [0, 0, 0])).toBe(false);
    expect(isEmoteWithinChatRange("wren", "me", [0, 0, 0], null)).toBe(false);
  });
});
