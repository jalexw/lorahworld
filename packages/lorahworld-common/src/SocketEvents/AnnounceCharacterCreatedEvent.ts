import { createCharacterSchema } from "@/player";
import type { z as zod } from "zod";

/** Acknowledges a successful `createCharacter` request with the new character. */
export function createAnnounceCharacterCreatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("characterCreated"),
      character: createCharacterSchema(z),
    })
    .required({
      type: true,
      character: true,
    })
    .strict();
}

export type AnnounceCharacterCreatedEvent = zod.infer<
  ReturnType<typeof createAnnounceCharacterCreatedEventSchema>
>;
