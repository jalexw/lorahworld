import {
  createCharacterNameSchema,
  createPlayerAppearanceDefinitionSchema,
} from "@/player";
import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import {
  createCharacterAppearancePairingRefinement,
  createCharacterIdentityPairingRefinement,
} from "./character-identity-pairing";

export function createAnnounceServerPlayerListEventSchema(z: typeof zod) {
  const playerListReferenceSchema = z.object({
    uid: z.string().uuid(),
    // (Optional) User may have joined the server but not selected a character
    // yet; when they have, character_id, character_name and the appearance the
    // client draws their headshot from are all set together.
    character_id: z.string().uuid().optional(),
    character_name: createCharacterNameSchema(z).optional(),
    character_appearance: createPlayerAppearanceDefinitionSchema(z).optional(),
    // Whether the server considers this user an admin (i.e. may run privileged
    // commands like /time), so the lobby can badge them.
    is_admin: z.boolean(),
    // (Optional) The world they are playing in, so a player list can say
    // who is nearby. Unset in the lobby — and for a player nobody may see
    // (a spectator), whose whereabouts the list does not give away.
    world: createWorldIdSchema(z).optional(),
  }).required({
    uid: true,
    is_admin: true,
  }).strict()
    .superRefine(createCharacterIdentityPairingRefinement(z))
    .superRefine(createCharacterAppearancePairingRefinement(z));

  const playerListSchema = playerListReferenceSchema.array().readonly()
    .describe("A list of players currently connected to the game server");

  return z
    .object({
      type: z.literal("serverPlayerList"),
      server_timestamp: z.number().nonnegative(),
      players: playerListSchema
    })
    .required({
      server_timestamp: true,
      type: true,
      players: true,
    })
    .strict();
}

export type AnnounceServerPlayerListEvent = zod.infer<
  ReturnType<typeof createAnnounceServerPlayerListEventSchema>
>;
