// SendServerAnnouncementRequest.ts
//
// The admin `sendServerAnnouncement` command (the chat's `/announce`): send a
// message to every player on the server, from the server rather than from
// the admin's character. Sent as `sendServerAnnouncement(request, ack)` and
// validated as this object; the whole exchange is the acknowledgement, which
// is a refusal for players that are not admins. Players receive the message
// as a `serverMessage` event.

import type { z as zod } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

export function createSendServerAnnouncementRequestSchema(z: typeof zod) {
  return z
    .object({
      message: z
        .string()
        .trim()
        .min(1, "Announcements cannot be empty!")
        .max(
          CHAT_MESSAGE_MAX_LENGTH,
          `Announcements must be at most ${CHAT_MESSAGE_MAX_LENGTH} characters long!`,
        )
        .describe("What to announce (trimmed)."),
    })
    .strict();
}

export type SendServerAnnouncementRequest = zod.infer<
  ReturnType<typeof createSendServerAnnouncementRequestSchema>
>;

/**
 * Acknowledgement of a `sendServerAnnouncement` command: how many players
 * (distinct connected users, lobby included) it went out to, or a refusal
 * with a reason the caller can show the player.
 */
export function createSendServerAnnouncementResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        recipients: z
          .number()
          .int()
          .nonnegative()
          .describe("Connected players the announcement was sent to."),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type SendServerAnnouncementResponse = zod.infer<
  ReturnType<typeof createSendServerAnnouncementResponseSchema>
>;
