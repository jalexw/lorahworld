// AnswerPartyInviteRequest.ts
//
// Accept or decline an invitation to a party (the invitation toast's
// buttons, the Players list, the chat's `/party accept` / `/party
// decline`). Sent as `answerPartyInvite(request, ack)`. Accepting joins
// the party — refused while the player is in another one —; declining
// tells the party so. Either way the invitation is gone.

import type { z as zod } from "zod";

export function createAnswerPartyInviteRequestSchema(z: typeof zod) {
  return z
    .object({
      party_id: z.string().uuid().describe("The party whose invitation this answers."),
      accept: z.boolean(),
    })
    .strict();
}

export type AnswerPartyInviteRequest = zod.infer<
  ReturnType<typeof createAnswerPartyInviteRequestSchema>
>;
