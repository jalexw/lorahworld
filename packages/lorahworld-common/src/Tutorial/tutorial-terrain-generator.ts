// tutorial-terrain-generator.ts
//
// The generator the tutorial world is stored with: the shared layout world
// builder (`@/Dungeons/layout-terrain-generator.ts`) laying out the vale —
// grass floor, mossy stone walls too tall to climb, the ledges, paths,
// fences, flowers, trees and crafting stations of its map — sunk into an
// endless grassy plateau level with the wall tops. The vale is the same
// whatever the world's seed. Unlisted, like the dungeons' generators:
// nobody creates a tutorial world by picking a generator.

import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import { createLayoutTerrainGenerator } from "@/Dungeons/layout-terrain-generator";
import { TUTORIAL_TERRAIN_GENERATOR_ID, TUTORIAL_WORLD_NAME } from "./tutorial-ids";
import { TUTORIAL_WALL_HEIGHT } from "./tutorial-map";
import { getTutorialLayout, TUTORIAL_FLOOR_TERRAIN_TYPE } from "./tutorial-layout";

let generator: IChunkTerrainGenerator | null = null;

export function getTutorialTerrainGenerator(): IChunkTerrainGenerator {
  return (generator ??= createLayoutTerrainGenerator({
    id: TUTORIAL_TERRAIN_GENERATOR_ID,
    display_name: TUTORIAL_WORLD_NAME,
    description:
      "The tutorial vale every new character starts in: a walled glade, a path, ledges to jump, an armoury, a training yard of dummies and the rift out into the world.",
    floor_terrain_type: TUTORIAL_FLOOR_TERRAIN_TYPE,
    wall_block_type: "MOSSY_STONE",
    wall_height: TUTORIAL_WALL_HEIGHT,
    rock_terrain_type: TUTORIAL_FLOOR_TERRAIN_TYPE,
    layoutFor: getTutorialLayout,
  }));
}

/** The tutorial's generators, for the terrain generator registry. */
export function listTutorialTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return [getTutorialTerrainGenerator()];
}
