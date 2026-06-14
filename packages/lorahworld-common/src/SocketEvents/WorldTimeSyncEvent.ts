import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createWorldTimeSyncEventSchema(z: typeof zod) {
  return z
    .object({
      server_time: z.number().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      world: createWorldIdSchema(z),
      type: z.literal("timeSync"),
    })
    .required({
      server_time: true,
      server_tick: true,
      world: true,
      type: true,
    })
    .strict();
}

export type WorldTimeSyncEvent = zod.infer<
  ReturnType<typeof createWorldTimeSyncEventSchema>
>;
