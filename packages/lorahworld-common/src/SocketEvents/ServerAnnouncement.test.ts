import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";
import {
  createSendServerAnnouncementRequestSchema,
  createSendServerAnnouncementResponseSchema,
} from "./SendServerAnnouncementRequest";
import { createAnnounceServerMessageEventSchema } from "./AnnounceServerMessageEvent";

const requestSchema = createSendServerAnnouncementRequestSchema(z);
const responseSchema = createSendServerAnnouncementResponseSchema(z);
const eventSchema = createAnnounceServerMessageEventSchema(z);

describe("sendServerAnnouncement request schema", () => {
  test("accepts and trims a message", () => {
    expect(requestSchema.parse({ message: "  restart in 5 minutes  " })).toEqual({
      message: "restart in 5 minutes",
    });
  });

  test("rejects an empty or whitespace-only message", () => {
    expect(requestSchema.safeParse({ message: "" }).success).toBe(false);
    expect(requestSchema.safeParse({ message: "   " }).success).toBe(false);
    expect(requestSchema.safeParse({}).success).toBe(false);
  });

  test("rejects a message over the chat length limit", () => {
    expect(
      requestSchema.safeParse({ message: "a".repeat(CHAT_MESSAGE_MAX_LENGTH + 1) })
        .success,
    ).toBe(false);
    expect(
      requestSchema.safeParse({ message: "a".repeat(CHAT_MESSAGE_MAX_LENGTH) })
        .success,
    ).toBe(true);
  });

  test("rejects unknown keys", () => {
    expect(
      requestSchema.safeParse({ message: "hi", from: "someone" }).success,
    ).toBe(false);
  });
});

describe("sendServerAnnouncement response schema", () => {
  test("accepts an acknowledgement or a refusal", () => {
    expect(responseSchema.safeParse({ ok: true, recipients: 3 }).success).toBe(true);
    expect(
      responseSchema.safeParse({ ok: false, reason: "Only admins can announce." })
        .success,
    ).toBe(true);
    expect(responseSchema.safeParse({ ok: true, recipients: -1 }).success).toBe(
      false,
    );
  });
});

describe("serverMessage event schema", () => {
  test("accepts a server message", () => {
    expect(
      eventSchema.safeParse({
        type: "serverMessage",
        server_timestamp: 1,
        message: "hello",
      }).success,
    ).toBe(true);
  });

  test("rejects an empty message", () => {
    expect(
      eventSchema.safeParse({ type: "serverMessage", server_timestamp: 1, message: "" })
        .success,
    ).toBe(false);
  });
});
