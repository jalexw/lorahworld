import type { z as zod } from "zod";

export function createClientControlsInputSchema(z: typeof zod) {
  return z.object({
    type: z.literal("input"),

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

    // Input sequence number for client-side prediction
    sequence: z.number().nonnegative().int(),

    // Timestamp for synchronization
    timestamp: z.number().nonnegative(),

    // Player ID
    uid: z.string().uuid(),
    socket_id: z.string()
  }).required({
    type: true,
    timestamp: true,
    uid: true,
    socket_id: true
  }).strict();
}

export type ClientControlsInput = zod.infer<ReturnType<typeof createClientControlsInputSchema>>
