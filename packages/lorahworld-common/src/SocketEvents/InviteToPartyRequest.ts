// InviteToPartyRequest.ts
//
// Ask another player to join one's party (the chat's `/invite`, `/party
// invite`, the Players list's Invite button). Sent as `inviteToParty(
// request, ack)`. The server finds them among the players playing — by
// the character name others see them as (any case) or by uid, like a
// whisper — and, when the inviter is in no party yet, forms one around
// the inviter. The player asked hears a `partyNotice` (`invite_received`)
// and finds the invitation in their `partyUpdated`; it lapses after
// PARTY_INVITE_TTL_MS. Asking again before then renews it.

import type { z as zod } from "zod";
import { createPartyPlayerSchema } from "@/Parties";
import { PRIVATE_MESSAGE_RECIPIENT_MAX_LENGTH } from "./SendPrivateMessageRequest";

export function createInviteToPartyRequestSchema(z: typeof zod) {
  return z
    .object({
      to: z
        .string()
        .trim()
        .min(1, "Say whom to invite!")
        .max(PRIVATE_MESSAGE_RECIPIENT_MAX_LENGTH)
        .describe("The player to invite: their character name (any case) or uid."),
    })
    .strict();
}

export type InviteToPartyRequest = zod.infer<
  ReturnType<typeof createInviteToPartyRequestSchema>
>;

/**
 * Acknowledgement of an `inviteToParty`: the player asked, or a refusal
 * with a reason the caller can show the player.
 */
export function createInviteToPartyResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z.object({ ok: z.literal(true), to: createPartyPlayerSchema(z) }).strict(),
    z.object({ ok: z.literal(false), reason: z.string().min(1) }).strict(),
  ]);
}

export type InviteToPartyResponse = zod.infer<
  ReturnType<typeof createInviteToPartyResponseSchema>
>;
