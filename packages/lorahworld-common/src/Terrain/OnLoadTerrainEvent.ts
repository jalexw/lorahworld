import type { z as zod } from "zod";
import { createTerrainDefinitionSchema } from "./Terrain";

export function createOnLoadTerrainEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("onLoadTerrain"),
      terrain: createTerrainDefinitionSchema(z).array().readonly(),
    })
    .required({
      type: true,
      terrain: true,
    })
    .strict();
}

export type OnLoadTerrainEvent = zod.infer<
  ReturnType<typeof createOnLoadTerrainEventSchema>
>;
