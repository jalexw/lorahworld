import type { z as zod } from "zod";

export function createPlayerStateUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerStateUpdated"),
      uid: z.string().uuid(),
      server_tick: z.number().nonnegative().int(),
      health: z.number().nonnegative(),
      mana: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      server_tick: true,
      health: true,
      mana: true,
    })
    .strict();
}

export type PlayerStateUpdatedEvent = zod.infer<
  ReturnType<typeof createPlayerStateUpdatedEventSchema>
>;
