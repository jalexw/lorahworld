import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  createSendChatMessageRequestSchema,
} from "./SendChatMessageRequest";
import { createAnnounceChatMessageEventSchema } from "./AnnounceChatMessageEvent";

const sendChatMessageRequestSchema = createSendChatMessageRequestSchema(z);
const announceChatMessageEventSchema = createAnnounceChatMessageEventSchema(z);

const UID = "22222222-2222-2222-2222-222222222222" as const;
const CHARACTER_ID = "44444444-4444-4444-4444-444444444444" as const;

describe("sendChatMessage request schema", () => {
  test("accepts a simple message", () => {
    const parsed = sendChatMessageRequestSchema.safeParse({
      type: "sendChatMessage",
      message: "hello world",
    });
    expect(parsed.success).toBe(true);
  });

  test("trims surrounding whitespace", () => {
    const parsed = sendChatMessageRequestSchema.parse({
      type: "sendChatMessage",
      message: "  hello  ",
    });
    expect(parsed.message).toBe("hello");
  });

  test("rejects a whitespace-only message", () => {
    const parsed = sendChatMessageRequestSchema.safeParse({
      type: "sendChatMessage",
      message: "   ",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a message over the maximum length", () => {
    const parsed = sendChatMessageRequestSchema.safeParse({
      type: "sendChatMessage",
      message: "a".repeat(CHAT_MESSAGE_MAX_LENGTH + 1),
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects unknown keys", () => {
    const parsed = sendChatMessageRequestSchema.safeParse({
      type: "sendChatMessage",
      message: "hello",
      extra: true,
    });
    expect(parsed.success).toBe(false);
  });
});

describe("chatMessage announcement schema", () => {
  test("accepts a broadcast chat message", () => {
    const parsed = announceChatMessageEventSchema.safeParse({
      type: "chatMessage",
      server_timestamp: Date.now(),
      uid: UID,
      character_id: CHARACTER_ID,
      character_name: "player_one",
      message: "hello world",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a message without a character name", () => {
    const parsed = announceChatMessageEventSchema.safeParse({
      type: "chatMessage",
      server_timestamp: Date.now(),
      uid: UID,
      character_id: CHARACTER_ID,
      message: "hello world",
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a message without a character id", () => {
    const parsed = announceChatMessageEventSchema.safeParse({
      type: "chatMessage",
      server_timestamp: Date.now(),
      uid: UID,
      character_name: "player_one",
      message: "hello world",
    });
    expect(parsed.success).toBe(false);
  });
});
