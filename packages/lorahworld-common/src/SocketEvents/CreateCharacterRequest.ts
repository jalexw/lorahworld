import { createCharacterNameSchema, createPlayerAppearanceDefinitionSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * Ask the server to create a new character owned by the authenticated user.
 * The character name must be unique across the game server; the appearance is
 * optional (the server falls back to the default appearance).
 */
export function createCreateCharacterRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("createCharacter"),
      name: createCharacterNameSchema(z),
      appearance: createPlayerAppearanceDefinitionSchema(z).optional(),
    })
    .required({
      type: true,
      name: true,
    })
    .strict();
}

export type CreateCharacterRequest = zod.infer<
  ReturnType<typeof createCreateCharacterRequestSchema>
>;
