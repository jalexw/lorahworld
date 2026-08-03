import { createPlayerAppearanceDefinitionSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * Ask the server to replace the appearance configuration of one of the
 * authenticated user's characters.
 */
export function createUpdateCharacterAppearanceRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("updateCharacterAppearance"),
      character_id: z.string().uuid(),
      appearance: createPlayerAppearanceDefinitionSchema(z),
    })
    .required({
      type: true,
      character_id: true,
      appearance: true,
    })
    .strict();
}

export type UpdateCharacterAppearanceRequest = zod.infer<
  ReturnType<typeof createUpdateCharacterAppearanceRequestSchema>
>;
