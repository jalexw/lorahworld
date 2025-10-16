import type { z as zod } from "zod";

export function createPlayerStateUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerStateUpdated"),
      username: z.string(),
      server_tick: z.number().nonnegative().int(),
      health: z.number().nonnegative(),
    })
    .required({
      type: true,
      username: true,
      server_tick: true,
      health: true,
    })
    .strict();
}

export type PlayerStateUpdatedEvent = zod.infer<
  ReturnType<typeof createPlayerStateUpdatedEventSchema>
>;
