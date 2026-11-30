import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createPlayerMovementEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerMoved"),
      uid: z.string().uuid(),
      world: createWorldIdSchema(z),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
      last_input_sequence: z.number().nonnegative().int(),
      /** Whether the player is crouching, which drives the crouch animations. */
      crouching: z.boolean().optional(),
      /** Whether the player is swimming, which drives the swimming animations. */
      swimming: z.boolean().optional(),
      /** Whether the player is sprinting, which drives the running animation. */
      sprinting: z.boolean().optional(),
      /**
       * Sprint stamina left as of `last_input_sequence`: the controlling
       * client reconciles its predicted stamina to it, and the HUD draws it.
       */
      stamina: z.number().nonnegative().optional(),
      /** The player's stamina pool (scaled by their Stamina stat). */
      max_stamina: z.number().positive().optional(),
      /** Ran out of stamina and cannot sprint until it has recovered. */
      stamina_exhausted: z.boolean().optional(),
    })
    .required({
      type: true,
      uid: true,
      world: true,
      position: true,
      velocity: true,
      server_tick: true,
      server_timestamp: true,
      last_input_sequence: true,
    })
    .strict();
}

export type PlayerMovementEvent = zod.infer<
  ReturnType<typeof createPlayerMovementEventSchema>
>;
