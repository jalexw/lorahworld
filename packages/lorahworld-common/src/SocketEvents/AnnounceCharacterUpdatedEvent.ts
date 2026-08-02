import { createCharacterSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * Acknowledges a successful character mutation (e.g. an
 * `updateCharacterAppearance` request) with the character's stored state.
 */
export function createAnnounceCharacterUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("characterUpdated"),
      character: createCharacterSchema(z),
    })
    .required({
      type: true,
      character: true,
    })
    .strict();
}

export type AnnounceCharacterUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceCharacterUpdatedEventSchema>
>;
