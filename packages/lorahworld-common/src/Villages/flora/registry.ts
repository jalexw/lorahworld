// registry.ts
//
// Every village flora, and which a biome's villages have. A new biome is a
// line in BIOME_VILLAGE_FLORAS; a new flora a file in `floras/`.

import type { BiomeId } from "@/Terrain/ChunkTerrainGenerator/biomes/biome-registry";
import type { IVillageFlora, TVillageFloraId } from "./VillageFlora";
import { ALPINE_FLORA } from "./floras/alpine";
import { AUTUMN_FLORA } from "./floras/autumn";
import { BLEAK_FLORA } from "./floras/bleak";
import { BLOSSOM_FLORA } from "./floras/blossom";
import { BOREAL_FLORA } from "./floras/boreal";
import { COAST_FLORA } from "./floras/coast";
import { DESERT_FLORA } from "./floras/desert";
import { FROZEN_FLORA } from "./floras/frozen";
import { JUNGLE_FLORA } from "./floras/jungle";
import { SAVANNA_FLORA } from "./floras/savanna";
import { TEMPERATE_FLORA } from "./floras/temperate";

export const VILLAGE_FLORAS: Record<TVillageFloraId, IVillageFlora> = {
  temperate: TEMPERATE_FLORA,
  blossom: BLOSSOM_FLORA,
  autumn: AUTUMN_FLORA,
  boreal: BOREAL_FLORA,
  frozen: FROZEN_FLORA,
  alpine: ALPINE_FLORA,
  bleak: BLEAK_FLORA,
  savanna: SAVANNA_FLORA,
  desert: DESERT_FLORA,
  jungle: JUNGLE_FLORA,
  coast: COAST_FLORA,
};

/**
 * What grows in a village whose centre lies in each biome — the ones no
 * village is rolled in too: it may sprawl into a biome beside its own, its
 * centre with it. (None is ever built on water.)
 */
export const BIOME_VILLAGE_FLORAS: Record<BiomeId, TVillageFloraId> = {
  ocean: "coast",
  frozen_ocean: "frozen",
  beach: "coast",
  stony_shore: "alpine",
  desert: "desert",
  plains: "temperate",
  forest: "temperate",
  cherry_grove: "blossom",
  dead_forest: "bleak",
  savanna: "savanna",
  jungle: "jungle",
  tundra: "frozen",
  taiga: "boreal",
  autumn_forest: "autumn",
  mountains: "alpine",
  snowy_mountains: "frozen",
};

/** What grows in a village standing in a biome; in none (the spawn town, on its plaza of grass), a green land's. */
export function villageFloraFor(biome?: BiomeId): IVillageFlora {
  return VILLAGE_FLORAS[biome === undefined ? "temperate" : BIOME_VILLAGE_FLORAS[biome]];
}
