import type { z as zod } from "zod";

export function createClientControlsInputSchema(z: typeof zod) {
  return z.object({
    // Movement controls
    moveForward: z.boolean().default(false),
    moveBackward: z.boolean().default(false),
    moveLeft: z.boolean().default(false),
    moveRight: z.boolean().default(false),

    // Actions
    jump: z.boolean().default(false),

    // Mouse/camera
    mouseX: z.number().optional(),
    mouseY: z.number().optional(),

    // Timestamp for synchronization
    timestamp: z.number().nonnegative(),

    // Player ID
    playerId: z.string(),
  }).strict();
}

export type ClientControlsInput = zod.infer<ReturnType<typeof createClientControlsInputSchema>>
