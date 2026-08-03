import { createCharacterNameSchema, createPlayerAppearanceDefinitionSchema } from "@/player";
import type { z as zod } from "zod";

export function createAnnouncePlayerJoinedWorldEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerJoinedWorld"),
      uid: z.string().uuid(),
      character_id: z.string().uuid(),
      character_name: createCharacterNameSchema(z),
      appearance: createPlayerAppearanceDefinitionSchema(z)
    })
    .required({
      type: true,
      uid: true,
      character_id: true,
      character_name: true,
      appearance: true
    })
    .strict();
}

export type AnnouncePlayerJoinedWorldEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerJoinedWorldEventSchema>
>;
