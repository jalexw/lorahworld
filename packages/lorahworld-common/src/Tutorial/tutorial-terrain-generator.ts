// tutorial-terrain-generator.ts
//
// The generator the tutorial world is stored with: the vale (see `valley/`)
// on the smooth terrain — every chunk one heightfield tile sampled from the
// valley's ground (so tiles meet without a seam), its road, plazas and
// snowy peaks as surface patches, the pond's water on the tiles it lies
// in — and the vale's blocks a chunk at a time. The same vale whatever the
// world's seed. Unlisted, like the dungeons' generators: nobody creates a
// tutorial world by picking a generator.

import type { ChunkCoordinates } from "@/ChunkCoordinates";
import type { TerrainDefinition, TerrainType } from "@/Terrain";
import { createHeightfieldTerrain } from "@/Terrain/heightfield/heightfield-build";
import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import generateUniqueTerrainId from "@/Terrain/ChunkTerrainGenerator/generateUniqueTerrainId";
import { TUTORIAL_TERRAIN_GENERATOR_ID, TUTORIAL_WORLD_NAME } from "./tutorial-ids";
import { VALLEY_POND, VALLEY_WATER_LEVEL } from "./valley/valley-plan";
import { valleyGroundHeight } from "./valley/valley-ground";
import { valleySurfaceAt } from "./valley/valley-surface";
import { valleyColumnGround } from "./valley/valley-cells";
import { valleyChunkBlocks } from "./valley/valley-blocks";

/** Whether the pond reaches into a chunk's footprint. */
function touchesPond(x0: number, z0: number, size: number): boolean {
  const reach: number = VALLEY_POND.radius + 1;
  return (
    x0 <= VALLEY_POND.x + reach &&
    x0 + size >= VALLEY_POND.x - reach &&
    z0 <= VALLEY_POND.z + reach &&
    z0 + size >= VALLEY_POND.z - reach
  );
}

/** The chunk's columns whose ground is not grass, grouped by what it is. */
function surfacePatches(x0: number, z0: number, size: number): { terrain_type: TerrainType; cells: number[] }[] {
  const patches = new Map<TerrainType, number[]>();
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const surface = valleySurfaceAt(x0 + i, z0 + j, valleyColumnGround(x0 + i, z0 + j).max);
      if (surface) {
        let cells = patches.get(surface);
        if (!cells) {
          cells = [];
          patches.set(surface, cells);
        }
        cells.push(j * size + i);
      }
    }
  }
  return [...patches].map(([terrain_type, cells]) => ({ terrain_type, cells }));
}

let generator: IChunkTerrainGenerator | null = null;

export function getTutorialTerrainGenerator(): IChunkTerrainGenerator {
  return (generator ??= {
    id: TUTORIAL_TERRAIN_GENERATOR_ID,
    display_name: TUTORIAL_WORLD_NAME,
    description:
      "The tutorial vale every new character starts in: a village along the floor of a deep valley — a meadow and a pond, a road through the square, a terrace with an armoury and a training yard — walled in by mountains, and the rift out at its end.",
    generateChunkTerrain(chunkCoords: ChunkCoordinates, context): TerrainDefinition[] {
      const size: number = context.config.chunk_size;
      const x0: number = chunkCoords.x * size;
      const z0: number = chunkCoords.y * size;
      const tile = createHeightfieldTerrain({
        id: generateUniqueTerrainId((candidate) => context.isTerrainIdTaken(candidate)),
        terrain_type: "GRASS",
        origin_x: x0,
        origin_z: z0,
        width: size,
        length: size,
        heightAt: valleyGroundHeight,
        water: touchesPond(x0, z0, size) ? { level: VALLEY_WATER_LEVEL, frozen: false } : null,
      });
      const patches = surfacePatches(x0, z0, size);
      return [patches.length > 0 ? { ...tile, surface_patches: patches } : tile];
    },
    generateChunkBlocks(chunkCoords: ChunkCoordinates, context) {
      return valleyChunkBlocks(chunkCoords.x, chunkCoords.y, context.config.chunk_size);
    },
  });
}

/** The tutorial's generators, for the terrain generator registry. */
export function listTutorialTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return [getTutorialTerrainGenerator()];
}
