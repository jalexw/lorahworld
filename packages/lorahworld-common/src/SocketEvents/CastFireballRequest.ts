import type { z as zod } from "zod";

/**
 * Client → server request to cast a fireball. The server stamps the uid from
 * the authenticated socket, checks mana and the cast cooldown, and spawns
 * the projectile flying along the aim direction described by yaw + pitch
 * (matching the camera's look direction convention; pitch > 0 aims up).
 */
export function createCastFireballRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("castFireball"),
      uid: z.string().uuid(),
      /** Horizontal aim heading (forward = (sin(yaw), 0, cos(yaw))). */
      yaw: z.number().finite(),
      /** Vertical aim angle in radians; positive aims up. */
      pitch: z
        .number()
        .finite()
        .min(-Math.PI / 2)
        .max(Math.PI / 2),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      yaw: true,
      pitch: true,
      timestamp: true,
    })
    .strict();
}

export type CastFireballRequest = zod.infer<
  ReturnType<typeof createCastFireballRequestSchema>
>;
