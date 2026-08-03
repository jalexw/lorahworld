import type { z as zod } from "zod";

/**
 * Sent when a character mutation (`createCharacter`,
 * `updateCharacterAppearance`, or `deleteCharacter`) is refused, e.g. the
 * character name is already taken or the character does not belong to the
 * authenticated user.
 */
export function createAnnounceCharacterActionRejectedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("characterActionRejected"),
      action: z.enum([
        "createCharacter",
        "updateCharacterAppearance",
        "deleteCharacter",
      ]),
      reason: z.string(),
    })
    .required({
      type: true,
      action: true,
      reason: true,
    })
    .strict();
}

export type AnnounceCharacterActionRejectedEvent = zod.infer<
  ReturnType<typeof createAnnounceCharacterActionRejectedEventSchema>
>;
