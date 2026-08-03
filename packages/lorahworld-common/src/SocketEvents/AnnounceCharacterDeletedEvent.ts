import { createCharacterSchema } from "@/player";
import type { z as zod } from "zod";

/**
 * Acknowledges a successful `deleteCharacter` request with the deleted
 * character's last stored state.
 */
export function createAnnounceCharacterDeletedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("characterDeleted"),
      character: createCharacterSchema(z),
    })
    .required({
      type: true,
      character: true,
    })
    .strict();
}

export type AnnounceCharacterDeletedEvent = zod.infer<
  ReturnType<typeof createAnnounceCharacterDeletedEventSchema>
>;
