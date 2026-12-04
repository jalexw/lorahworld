// PartyView.ts
//
// A party as a member sees it — who is in it, who leads it, where each of
// them is, and whom it has invited — and an invitation as the player asked
// sees it. The server sends a player the whole of both whenever either
// changes (`partyUpdated`): small enough that resending beats diffing, and
// a client that missed one is put right by the next.

import type { z as zod } from "zod";
import { createCharacterNameSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";
import { MAX_PARTY_SIZE } from "./party-rules";

/** A player a party names: who (uid) and what to call them. */
export function createPartyPlayerSchema(z: typeof zod) {
  return z
    .object({
      uid: z.string().uuid(),
      character_name: createCharacterNameSchema(z),
    })
    .strict();
}

export type PartyPlayer = zod.infer<ReturnType<typeof createPartyPlayerSchema>>;

/** One member of a party. */
export function createPartyMemberViewSchema(z: typeof zod) {
  return z
    .object({
      uid: z.string().uuid(),
      // The character they last played as: a member back in the lobby, or
      // away, keeps the name they were known by
      character_name: createCharacterNameSchema(z),
      // The world they are playing in. Unset in the lobby, while away, and
      // for a member nobody may see (a spectator), like the player list
      world: createWorldIdSchema(z).optional(),
      // False while every connection of theirs is closed: they keep their
      // place for PARTY_OFFLINE_GRACE_MS before the party lets them go
      online: z.boolean(),
    })
    .strict();
}

export type PartyMemberView = zod.infer<ReturnType<typeof createPartyMemberViewSchema>>;

/** The party a player is in. */
export function createPartyViewSchema(z: typeof zod) {
  return z
    .object({
      party_id: z.string().uuid(),
      // Always one of the members
      leader_uid: z.string().uuid(),
      // In the order they joined, the founder first
      members: z.array(createPartyMemberViewSchema(z)).min(1).max(MAX_PARTY_SIZE),
      // Players invited and not yet answered (an invitation lapses after
      // PARTY_INVITE_TTL_MS)
      invited: z.array(createPartyPlayerSchema(z)).max(MAX_PARTY_SIZE),
    })
    .strict();
}

export type PartyView = zod.infer<ReturnType<typeof createPartyViewSchema>>;

/** An invitation to a party, as the player invited sees it. */
export function createPartyInviteViewSchema(z: typeof zod) {
  return z
    .object({
      party_id: z.string().uuid(),
      // Who sent it
      from: createPartyPlayerSchema(z),
      // How many are in the party now
      member_count: z.number().int().min(1).max(MAX_PARTY_SIZE),
    })
    .strict();
}

export type PartyInviteView = zod.infer<ReturnType<typeof createPartyInviteViewSchema>>;
