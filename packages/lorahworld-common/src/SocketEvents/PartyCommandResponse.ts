// PartyCommandResponse.ts
//
// The acknowledgement every party command but `inviteToParty` answers
// with (`answerPartyInvite`, `leaveParty`, `removeFromParty`,
// `promotePartyLeader`, `sendPartyMessage`): done, or refused with a
// reason the caller can show the player. What the party became is told
// separately, as a `partyUpdated` to everyone it concerns.

import type { z as zod } from "zod";

export function createPartyCommandResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z.object({ ok: z.literal(true) }).strict(),
    z.object({ ok: z.literal(false), reason: z.string().min(1) }).strict(),
  ]);
}

export type PartyCommandResponse = zod.infer<
  ReturnType<typeof createPartyCommandResponseSchema>
>;
