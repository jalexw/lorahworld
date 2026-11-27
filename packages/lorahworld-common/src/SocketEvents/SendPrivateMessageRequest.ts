// SendPrivateMessageRequest.ts
//
// A whisper: a chat message for one other player alone (the chat's `/msg`
// and its aliases, `/r` to answer). Sent as `sendPrivateMessage(request,
// ack)`. The server finds the recipient among the players playing — by
// the character name others see them as (any case) or by uid — and sends
// the whisper to every connection of the sender and of the recipient as a
// `privateMessage`; the acknowledgement names whom it reached, or refuses
// (the sender has not joined a world, nobody by that name is playing, a
// whisper to oneself).

import type { z as zod } from "zod";
import { createCharacterNameSchema } from "@/player";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

/**
 * Longest `to` the server reads: a uid (36 characters) or a character name
 * (at most 32), with room to spare.
 */
export const PRIVATE_MESSAGE_RECIPIENT_MAX_LENGTH = 64 as const satisfies number;

export function createSendPrivateMessageRequestSchema(z: typeof zod) {
  return z
    .object({
      to: z
        .string()
        .trim()
        .min(1, "Say whom to whisper to!")
        .max(PRIVATE_MESSAGE_RECIPIENT_MAX_LENGTH)
        .describe("The recipient: their character name (any case) or uid."),
      message: z
        .string()
        .trim()
        .min(1, "Whispers cannot be empty!")
        .max(
          CHAT_MESSAGE_MAX_LENGTH,
          `Whispers must be at most ${CHAT_MESSAGE_MAX_LENGTH} characters long!`,
        )
        .describe("What to whisper (trimmed)."),
    })
    .strict();
}

export type SendPrivateMessageRequest = zod.infer<
  ReturnType<typeof createSendPrivateMessageRequestSchema>
>;

/** Who a whisper is from or to: a playing player and their character. */
export function createPrivateMessagePartySchema(z: typeof zod) {
  return z
    .object({
      uid: z.string().uuid(),
      character_name: createCharacterNameSchema(z),
    })
    .strict();
}

export type PrivateMessageParty = zod.infer<
  ReturnType<typeof createPrivateMessagePartySchema>
>;

/**
 * Acknowledgement of a `sendPrivateMessage`: the player it reached, or a
 * refusal with a reason the caller can show the player.
 */
export function createSendPrivateMessageResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        to: createPrivateMessagePartySchema(z),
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

export type SendPrivateMessageResponse = zod.infer<
  ReturnType<typeof createSendPrivateMessageResponseSchema>
>;
