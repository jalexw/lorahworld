// generators.ts
//
// The registered biome generators: the same biome world (generator.ts) at
// two scales. biome_v1 is the original tuning; biome_v2, the default for
// new worlds, stretches every noise field BIOME_V2_NOISE_SCALE times so a
// biome is a region to travel through rather than a patch every couple of
// chunks. A world keeps the generator it was created with, so both stay
// registered.

import type { IChunkTerrainGenerator } from "../IChunkTerrainGenerator";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import {
  BIOMES_TERRAIN_GENERATOR_ID,
  BIOMES_V2_TERRAIN_GENERATOR_ID,
} from "./constants";
import {
  BIOME_V1_NOISE_TUNING,
  BIOME_V2_NOISE_SCALE,
  BIOME_V2_NOISE_TUNING,
  type IBiomeNoiseTuning,
} from "./noise-tuning";
import {
  createBiomesTerrainGenerator,
  type IBiomeGeneratorVariant,
} from "./generator";

const BIOME_WORLD_DESCRIPTION =
  "Four seeded noise fields shape every chunk: elevation carves oceans, " +
  "shores and mountains, temperature and moisture split the land into " +
  "cold tundra and taiga, temperate plains, forest and desert, and hot " +
  "savanna and jungle, and spookiness turns temperate land into cherry " +
  "groves or dead forest — with voxel trees, cactus columns, meadows of " +
  "grass and flowers, snow and ice in the cold, and layered cliffs " +
  "showing the stone beneath the topsoil.";

export const BIOME_V1_GENERATOR_VARIANT: IBiomeGeneratorVariant = {
  id: BIOMES_TERRAIN_GENERATOR_ID,
  display_name: "Biomes",
  description:
    BIOME_WORLD_DESCRIPTION +
    " The original scale: a new biome every few chunks.",
  tuning: BIOME_V1_NOISE_TUNING,
};

export const BIOME_V2_GENERATOR_VARIANT: IBiomeGeneratorVariant = {
  id: BIOMES_V2_TERRAIN_GENERATOR_ID,
  display_name: "Large Biomes",
  description:
    BIOME_WORLD_DESCRIPTION +
    ` Every noise field is stretched ${BIOME_V2_NOISE_SCALE} times over` +
    " the original Biomes generator, so oceans, mountain ranges and" +
    " climates span whole regions instead of a patchwork.",
  tuning: BIOME_V2_NOISE_TUNING,
};

/** Every biome generator variant, oldest first. */
export const BIOME_GENERATOR_VARIANTS: readonly IBiomeGeneratorVariant[] = [
  BIOME_V1_GENERATOR_VARIANT,
  BIOME_V2_GENERATOR_VARIANT,
];

/** The noise tuning a biome generator rolls with, or null for other generators. */
export function biomeNoiseTuningForGenerator(
  generator_id: TerrainGeneratorId,
): IBiomeNoiseTuning | null {
  return (
    BIOME_GENERATOR_VARIANTS.find((variant) => variant.id === generator_id)
      ?.tuning ?? null
  );
}

export const BiomesTerrainGenerator: IChunkTerrainGenerator =
  createBiomesTerrainGenerator(BIOME_V1_GENERATOR_VARIANT);

export const BiomesV2TerrainGenerator: IChunkTerrainGenerator =
  createBiomesTerrainGenerator(BIOME_V2_GENERATOR_VARIANT);

export default BiomesTerrainGenerator;
