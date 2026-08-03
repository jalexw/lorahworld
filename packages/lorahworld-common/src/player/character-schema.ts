import type { z as zod } from "zod";
import { createCharacterNameSchema } from "./character-name-schema";
import { createPlayerAppearanceDefinitionSchema } from "./player-appearance-definition";

/**
 * A playable character. Each user (uid) may own multiple characters; the
 * character id and character name are each unique across the whole game
 * server. A character carries its own appearance configuration.
 */
export function createCharacterSchema(z: typeof zod) {
  return z
    .object({
      character_id: z.string().uuid(),
      owner_uid: z.string().uuid(),
      name: createCharacterNameSchema(z),
      appearance: createPlayerAppearanceDefinitionSchema(z),
    })
    .required({
      character_id: true,
      owner_uid: true,
      name: true,
      appearance: true,
    })
    .strict();
}

export default createCharacterSchema;

export type Character = zod.infer<ReturnType<typeof createCharacterSchema>>;
