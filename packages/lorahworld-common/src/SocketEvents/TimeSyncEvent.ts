import type { z as zod } from "zod";

export function createTimeSyncEventSchema(z: typeof zod) {
  return z
    .object({
      serverTime: z.number().nonnegative(),
      serverTick: z.number().nonnegative().int(),
      type: z.literal("timeSync"),
    })
    .required({
      serverTime: true,
      serverTick: true,
      type: true,
    })
    .strict();
}

export type TimeSyncEvent = zod.infer<
  ReturnType<typeof createTimeSyncEventSchema>
>;
