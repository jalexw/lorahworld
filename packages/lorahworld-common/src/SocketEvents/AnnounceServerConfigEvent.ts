import createLorahworldServerConfigSchema from "@/LorahworldServerConfig";
import type { z as zod } from "zod";

export function createAnnounceServerConfigEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("serverConfig"),
      server_timestamp: z.number().nonnegative(),
      config: createLorahworldServerConfigSchema(z)
    })
    .required({
      server_timestamp: true,
      type: true,
      config: true,
    })
    .strict();
}

export type AnnounceServerConfigEvent = zod.infer<
  ReturnType<typeof createAnnounceServerConfigEventSchema>
>;
