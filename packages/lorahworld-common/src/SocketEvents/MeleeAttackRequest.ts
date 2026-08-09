import type { z as zod } from "zod";

/**
 * Client → server request to swing the held melee weapon. Discrete (one
 * event per swing) rather than a flag on the movement input, because
 * movement inputs are coalesced to the latest one per tick and a flag could
 * be dropped. The server stamps the uid from the authenticated socket before
 * the request reaches the game loop, resolves hits in an arc in front of the
 * attacker, and enforces the swing cooldown.
 */
export function createMeleeAttackRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("meleeAttack"),
      uid: z.string().uuid(),
      /** Horizontal facing of the swing (forward = (sin(yaw), 0, cos(yaw))). */
      yaw: z.number().finite(),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      yaw: true,
      timestamp: true,
    })
    .strict();
}

export type MeleeAttackRequest = zod.infer<
  ReturnType<typeof createMeleeAttackRequestSchema>
>;
