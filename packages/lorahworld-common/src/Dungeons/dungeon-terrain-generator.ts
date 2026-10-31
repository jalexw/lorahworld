// dungeon-terrain-generator.ts
//
// Builds a dungeon world from its layout: the shared layout world builder
// (`layout-terrain-generator.ts`) with the dungeon's floor, its own wall
// block and height, solid STONE rock beyond the map, and the layout its
// type resolves for the world's seed (hand-drawn, or rolled). So the
// dungeon is a fixed-size pit of halls carved out of endless rock,
// whatever the chunk size.

import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import type { IDungeonTypeDefinition } from "./DungeonType";
import type { IDungeonLayout } from "./DungeonLayout";
import { resolveDungeonLayout } from "./resolve-dungeon-layout";
import { createLayoutTerrainGenerator } from "./layout-terrain-generator";

export { doesChunkOverlapDungeon } from "./layout-terrain-generator";

export function createDungeonTerrainGenerator(
  definition: IDungeonTypeDefinition,
): IChunkTerrainGenerator {
  return createLayoutTerrainGenerator({
    id: definition.terrain_generator_id,
    display_name: definition.display_name,
    description: definition.description,
    floor_terrain_type: definition.floor_terrain_type,
    wall_block_type: definition.wall_block_type,
    wall_height: definition.wall_height,
    rock_terrain_type: "STONE",
    layoutFor: (seed: number): IDungeonLayout =>
      resolveDungeonLayout(definition.dungeon_type_id, seed),
  });
}
