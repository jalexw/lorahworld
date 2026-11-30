import { z } from "zod";

export const serverPlayerMovementDataSchema = z
  .object({
    uid: z.string().uuid(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    last_input_sequence: z.number().nonnegative().int().optional(),
    /**
     * Whether the player was holding crouch on the input this movement was
     * simulated from. Broadcast so every client can play the crouch
     * animations for the player, not just the one controlling them.
     */
    crouching: z.boolean().optional(),
    /**
     * Whether this movement was simulated swimming (in open water too deep
     * to stand in, see `physics/water/swimming.ts`), so every client can
     * play the swimming animations for the player.
     */
    swimming: z.boolean().optional(),
    /**
     * Whether this movement was simulated as a sprint (the input asked for
     * one, see `isSprintingInput`, and the player had the stamina for it),
     * so every client can play the running animation for the player
     * whatever their exact speed.
     */
    sprinting: z.boolean().optional(),
    /**
     * Sprint stamina left after this movement (see physics/SprintStamina.ts).
     * Absent until the player's first step after spawning: a full pool.
     */
    stamina: z.number().nonnegative().optional(),
    /** Ran out of stamina and cannot sprint until it has recovered. */
    stamina_exhausted: z.boolean().optional(),
  })
  .required({ uid: true, position: true, velocity: true })
  .strict();

export type ServerPlayerMovementData = z.infer<
  typeof serverPlayerMovementDataSchema
>;
