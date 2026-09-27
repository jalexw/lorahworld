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
    /**
     * Held while the player is crouching, which slows their movement (see
     * CROUCH_MOVEMENT_SPEED_MULTIPLIER) and plays the crouch animations.
     */
    crouch: z.boolean().default(false),
    /**
     * Held to sprint: while also pushing forward (and not crouching) the
     * player runs at SPRINT_SPEED_MULTIPLIER times the normal speed and
     * plays the sprinting animation, for as long as their stamina lasts. See
     * `isSprintingInput` and `SprintStamina.ts`.
     */
    sprint: z.boolean().default(false),

    // Mouse/camera
    mouseX: z.number().optional(),
    mouseY: z.number().optional(),

    /**
     * Horizontal camera heading in radians (forward = (sin, 0, cos), matching
     * the character model's yaw convention). Movement inputs are applied
     * relative to this heading. The legacy world-axis mapping
     * (moveForward = -z) corresponds to a heading of PI.
     */
    cameraYaw: z.number().finite(),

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
    socket_id: true,
    cameraYaw: true
  }).strict();
}

export type ClientControlsInput = zod.infer<ReturnType<typeof createClientControlsInputSchema>>
