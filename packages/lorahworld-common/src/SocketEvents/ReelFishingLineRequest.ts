import type { z as zod } from "zod";

/**
 * Client → server request to reel the player's fishing line in (a right
 * click with the line out): while a fish is biting it is landed — into
 * the player's pockets, earning fishing experience — otherwise the line
 * comes back empty. Stamped with the authenticated uid by the server;
 * ignored with no line out.
 */
export function createReelFishingLineRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("reelFishingLine"),
      uid: z.string().uuid(),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, timestamp: true })
    .strict();
}

export type ReelFishingLineRequest = zod.infer<ReturnType<typeof createReelFishingLineRequestSchema>>;
