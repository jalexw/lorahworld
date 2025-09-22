
import type { z as zod } from "zod";

const MIN_TICKRATE = 20 as const satisfies number;

export function createLorahworldServerConfigSchema(z: typeof zod) {
  return z.object({
    tickrate: z.number().min(MIN_TICKRATE).describe("Number of game ticks per real-life second")
  }).required({
    tickrate: true
  }).strict();
}

export default createLorahworldServerConfigSchema;

export type LorahworldServerConfig = zod.infer<ReturnType<typeof createLorahworldServerConfigSchema>>
