// PartyMemberRequest.ts
//
// The leader's commands on another member of their party, which name the
// member by uid: `removeFromParty` (the Players list's Remove, `/party
// kick`) and `promotePartyLeader` (Make leader, `/party leader`). Both are
// refused to anyone but the party's leader.

import type { z as zod } from "zod";

export function createPartyMemberRequestSchema(z: typeof zod) {
  return z
    .object({
      uid: z.string().uuid().describe("The member the command is about."),
    })
    .strict();
}

export type PartyMemberRequest = zod.infer<
  ReturnType<typeof createPartyMemberRequestSchema>
>;
