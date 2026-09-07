import type { z as zod } from "zod";

/**
 * Client → server request to stop breaking whatever block the player was
 * breaking (the mouse button was released, or the crosshair moved off the
 * block). Progress is forfeited; harmless when nothing was being broken.
 */
export function createStopBreakingBlockRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("stopBreakingBlock"),
      uid: z.string().uuid(),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, timestamp: true })
    .strict();
}

export type StopBreakingBlockRequest = zod.infer<
  ReturnType<typeof createStopBreakingBlockRequestSchema>
>;
