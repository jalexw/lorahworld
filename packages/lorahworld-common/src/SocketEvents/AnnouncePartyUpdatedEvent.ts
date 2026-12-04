import type { z as zod } from "zod";
import { createPartyInviteViewSchema, createPartyViewSchema } from "@/Parties";

/**
 * Where a player stands with parties: the party they are in (none: null)
 * and the invitations to other parties they have not answered. Sent to
 * every connection of the player whenever either changes — a member
 * joining or leaving, the lead passing on, a member moving between worlds
 * or going away, an invitation arriving or lapsing — and as the answer to
 * a `queryParty`. Always whole: the latest one is the truth.
 */
export function createAnnouncePartyUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("partyUpdated"),
      party: createPartyViewSchema(z).nullable(),
      invites: z.array(createPartyInviteViewSchema(z)),
    })
    .required({
      type: true,
      party: true,
      invites: true,
    })
    .strict();
}

export type AnnouncePartyUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnouncePartyUpdatedEventSchema>
>;
