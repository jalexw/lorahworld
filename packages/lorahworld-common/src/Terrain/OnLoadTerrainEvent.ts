import type { z as zod } from "zod";
import { createTerrainDefinitionSchema } from "./Terrain";
import { createWorldBlockDefinitionSchema } from "@/Blocks/Block";

export function createOnLoadTerrainEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("onLoadTerrain"),
      terrain: createTerrainDefinitionSchema(z).array().readonly(),
      /**
       * Voxel blocks in the streamed chunks (generated trees and persisted
       * player builds), so a chunk arrives with its terrain and its blocks
       * in one event. Optional so older payloads without it stay valid.
       */
      blocks: createWorldBlockDefinitionSchema(z).array().readonly().optional(),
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
