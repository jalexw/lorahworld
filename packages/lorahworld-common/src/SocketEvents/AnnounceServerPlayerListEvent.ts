import { createCharacterNameSchema } from "@/player";
import type { z as zod } from "zod";
import { createCharacterIdentityPairingRefinement } from "./character-identity-pairing";

export function createAnnounceServerPlayerListEventSchema(z: typeof zod) {
  const playerListReferenceSchema = z.object({
    uid: z.string().uuid(),
    // (Optional) User may have joined the server but not selected a character
    // yet; when they have, character_id and character_name are set together.
    character_id: z.string().uuid().optional(),
    character_name: createCharacterNameSchema(z).optional()
  }).required({
    uid: true,
  }).strict()
    .superRefine(createCharacterIdentityPairingRefinement(z));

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
