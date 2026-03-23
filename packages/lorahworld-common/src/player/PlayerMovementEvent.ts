import type { z as zod } from "zod";

export function createPlayerMovementEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerMoved"),
      username: z.string(),
      position: z.tuple([z.number(), z.number(), z.number()]),
      velocity: z.tuple([z.number(), z.number(), z.number()]),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
      last_input_sequence: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      username: true,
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
