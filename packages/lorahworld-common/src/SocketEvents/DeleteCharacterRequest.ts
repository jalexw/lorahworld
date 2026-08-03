import type { z as zod } from "zod";

/**
 * Ask the server to permanently delete one of the authenticated user's
 * characters.
 */
export function createDeleteCharacterRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("deleteCharacter"),
      character_id: z.string().uuid(),
    })
    .required({
      type: true,
      character_id: true,
    })
    .strict();
}

export type DeleteCharacterRequest = zod.infer<
  ReturnType<typeof createDeleteCharacterRequestSchema>
>;
