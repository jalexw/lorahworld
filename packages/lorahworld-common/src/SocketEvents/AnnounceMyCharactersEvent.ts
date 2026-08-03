import { createCharacterSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * The full list of characters owned by the authenticated user, sent in
 * response to a `queryMyCharacters` request.
 */
export function createAnnounceMyCharactersEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("myCharacters"),
      characters: createCharacterSchema(z).array().readonly(),
    })
    .required({
      type: true,
      characters: true,
    })
    .strict();
}

export type AnnounceMyCharactersEvent = zod.infer<
  ReturnType<typeof createAnnounceMyCharactersEventSchema>
>;
