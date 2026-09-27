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
     * Whether the input this movement was simulated from counted as
     * sprinting (see `isSprintingInput`), so every client can play the
     * running animation for the player whatever their exact speed.
     */
    sprinting: z.boolean().optional(),
  })
  .required({ uid: true, position: true, velocity: true })
  .strict();

export type ServerPlayerMovementData = z.infer<
  typeof serverPlayerMovementDataSchema
>;
