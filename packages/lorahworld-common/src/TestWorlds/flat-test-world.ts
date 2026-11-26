// flat-test-world.ts
//
// The simplest test world: one endless flat grass plane at height 0, with no
// ocean, no blocks and no height changes anywhere. A padded room for e2e
// tests of mechanics that want terrain out of the picture entirely (movement,
// combat, block building on level ground).

import type { TerrainDefinition } from "@/Terrain";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";
import { DEFAULT_WORLD_MOVEMENT_FRICTION } from "@/WorldDefinition";

export const FLAT_TEST_WORLD_GENERATOR_ID = "test_flat_v1" as const;
export const FLAT_TEST_WORLD_ID = "test-flat" as const;

/** Ground height everywhere in the flat test world. */
export const FLAT_TEST_WORLD_GROUND_Y = 0 as const satisfies number;

export const FlatTestWorldTerrainGenerator: IChunkTerrainGenerator = {
  id: FLAT_TEST_WORLD_GENERATOR_ID,
  display_name: "Flat Test World",
  description:
    "E2e test fixture: one endless flat grass plane at height 0 — no ocean, " +
    "no slopes, no generated blocks. Terrain can never interfere with " +
    "whatever mechanic a test is exercising.",
  generateChunkTerrain(chunkCoords, { config, isTerrainIdTaken }) {
    const chunk_size: number = config.chunk_size;
    const terrain: TerrainDefinition = {
      type: "terrain",
      terrain_type: "GRASS",
      geometry_type: "flat",
      length: chunk_size,
      width: chunk_size,
      origin: [
        chunkCoords.x * chunk_size,
        FLAT_TEST_WORLD_GROUND_Y,
        chunkCoords.y * chunk_size,
      ],
      id: generateUniqueTerrainId(isTerrainIdTaken),
    };
    return [terrain];
  },
};

export const FlatTestWorld: ITestWorldDefinition = {
  world_id: FLAT_TEST_WORLD_ID,
  display_name: "Flat Test World",
  description: FlatTestWorldTerrainGenerator.description,
  // Non-combat fixture: nothing may interrupt whatever a test is exercising
  mob_spawning: "no-mobs",
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  building: "enabled",
  pvp: "enabled",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
  atmosphere: "overworld",
  terrain_generator: FlatTestWorldTerrainGenerator,
};

export default FlatTestWorld;
