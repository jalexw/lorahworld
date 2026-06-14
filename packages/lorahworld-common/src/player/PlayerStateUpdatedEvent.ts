import type { z as zod } from "zod";
import createUsernameSchema from "./username-schema";

export function createPlayerStateUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerStateUpdated"),
      uid: z.string().uuid(),
      server_tick: z.number().nonnegative().int(),
      health: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      server_tick: true,
      health: true,
    })
    .strict();
}

export type PlayerStateUpdatedEvent = zod.infer<
  ReturnType<typeof createPlayerStateUpdatedEventSchema>
>;
