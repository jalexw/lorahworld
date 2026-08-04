import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createWorldTimeSyncEventSchema(z: typeof zod) {
  return z
    .object({
      server_time: z.number().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      world: createWorldIdSchema(z),
      world_time: z
        .number()
        .nonnegative()
        .describe(
          "Milliseconds elapsed on the world's own clock (real time since the world's time epoch).",
        ),
      day_length: z
        .number()
        .positive()
        .describe("Real milliseconds for one in-game day to pass in this world."),
      type: z.literal("timeSync"),
    })
    .required({
      server_time: true,
      server_tick: true,
      world: true,
      world_time: true,
      day_length: true,
      type: true,
    })
    .strict();
}

export type WorldTimeSyncEvent = zod.infer<
  ReturnType<typeof createWorldTimeSyncEventSchema>
>;
