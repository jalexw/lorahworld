import type { z as zod } from "zod";

const MIN_CHARACTER_NAME_LENGTH = 3;
const MAX_CHARACTER_NAME_LENGTH = 32;

export function createCharacterNameSchema(z: typeof zod) {
  return z
    .string()
    .min(
      MIN_CHARACTER_NAME_LENGTH,
      `Character name must be at least ${MIN_CHARACTER_NAME_LENGTH} letters long!`,
    )
    .max(
      MAX_CHARACTER_NAME_LENGTH,
      `Character name must be at most ${MAX_CHARACTER_NAME_LENGTH} letters long!`,
    )
    .describe(
      "Character name that will be used to identify this character to other players!",
    );
}

export default createCharacterNameSchema;

export type CharacterName = zod.infer<ReturnType<typeof createCharacterNameSchema>>;
