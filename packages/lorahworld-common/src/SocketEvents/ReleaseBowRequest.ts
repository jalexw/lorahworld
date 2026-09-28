import type { z as zod } from "zod";

/**
 * Client → server request to let go of the bow being drawn. With `fire`
 * set (left mouseup) the arrow is loosed along the aim described by yaw +
 * pitch — as hard and as fast as the draw the server measured allows, or
 * not at all when the draw was too short (the bow is simply lowered, and no
 * arrow is spent). With `fire` unset the draw is abandoned without a shot
 * (the player switched items, opened a menu, lost the pointer lock). A
 * no-op when nothing is being drawn. Stamped with the authenticated uid by
 * the server.
 */
export function createReleaseBowRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("releaseBow"),
      uid: z.string().uuid(),
      /** Loose the arrow (true) or lower the bow without a shot (false). */
      fire: z.boolean(),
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
      fire: true,
      yaw: true,
      pitch: true,
      timestamp: true,
    })
    .strict();
}

export type ReleaseBowRequest = zod.infer<
  ReturnType<typeof createReleaseBowRequestSchema>
>;
