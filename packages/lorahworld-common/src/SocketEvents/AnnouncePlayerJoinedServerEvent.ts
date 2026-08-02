import { createCharacterNameSchema, createPlayerAppearanceDefinitionSchema } from "@/player";
import type { z as zod } from "zod";

export function createAnnouncePlayerJoinedServerEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerJoinedServer"),
      uid: z.string().uuid(),
      // (Optional) The user may be connected without having picked a character yet
      character_id: z.string().uuid().optional(),
      character_name: createCharacterNameSchema(z).optional(),
      appearance: createPlayerAppearanceDefinitionSchema(z).optional(),
    })
    .required({
      type: true,
      uid: true
    })
    .strict();
}

export type AnnouncePlayerJoinedServerEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerJoinedServerEventSchema>
>;
