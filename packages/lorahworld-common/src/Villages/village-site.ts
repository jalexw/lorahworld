// village-site.ts
//
// Where a village stands, and what follows: its layout (rolled from the
// site's seed), its footprint — everything it builds, and a margin of open
// ground round it — the ground levelled for it, and the chunks it covers.
// A rolled village (`village`) has its footprint start in the chunk that
// rolled it and is kept only where every chunk it covers will take it
// (land, level enough to be levelled flat); the spawn town (`town`) stands
// on the spawn plaza at its centre. Pure.

import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { ICastleSiteChunk, TCastleSiteGround } from "@/Structures/castle/castle-site";
import type {
  IStructurePlan,
  IVillageSite,
  IVillageStructureDefinition,
} from "@/Structures/StructureType";
import { rollVillageLayout, type IVillageLayout } from "./village-layout";
import { growRect, translateRect, type IVillageRect } from "./village-rect";

/** Open ground kept round everything a village builds: no tree grows in it, and it is levelled too. */
export const VILLAGE_CLEARING_MARGIN = 2 as const satisfies number;

/** Salts the world's seed into each village site's own. */
const VILLAGE_SITE_SEED_SALT = 0x0571_1a9e as const satisfies number;

/** The seed of the village a chunk would roll (the spawn town's is its chunk's, (0, 0)). */
export function villageSiteSeed(world_seed: number, chunk_x: number, chunk_y: number): number {
  return hashLatticeSeed((world_seed + VILLAGE_SITE_SEED_SALT) >>> 0, chunk_x, chunk_y);
}

/** A planned village's layout. */
export function villagePlanLayout(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageLayout {
  return rollVillageLayout(definition.structure_id, definition.village, site.seed, site.max_extent);
}

/** A village's footprint in world cells: all it builds, and its clearing round it. */
export function villageSiteFootprint(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageRect {
  const layout = villagePlanLayout(definition, site);
  return translateRect(growRect(layout.bounds, VILLAGE_CLEARING_MARGIN), site.centre_x, site.centre_z);
}

/** The farthest a village's footprint reaches from its centre, either way. */
export function villageMaxReach(definition: IVillageStructureDefinition): number {
  return definition.village.max_extent + VILLAGE_CLEARING_MARGIN;
}

/** How many chunks a village's footprint spans at most along x or z. */
export function villageSiteSpanChunks(definition: IVillageStructureDefinition, chunk_size: number): number {
  return Math.ceil((chunk_size - 1 + villageMaxReach(definition) * 2 + 1) / chunk_size);
}

function plan(definition: IVillageStructureDefinition, site: IVillageSite): IStructurePlan {
  return {
    structure_id: definition.structure_id,
    anchor: [site.centre_x, site.floor_y, site.centre_z],
    village: site,
  };
}

/**
 * The village a chunk would build, footprint starting inside it, or null
 * when the ground will not take one: a chunk it covers unbuildable, or its
 * ground rising more than `max_rise` levels from its lowest to its highest.
 * It stands at the middle of that range, the ground levelled to it.
 */
export function planVillageSite(
  definition: IVillageStructureDefinition,
  world_seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: TCastleSiteGround,
  max_rise: number,
): IStructurePlan | null {
  const seed = villageSiteSeed(world_seed, chunk_x, chunk_y);
  const layout = rollVillageLayout(definition.structure_id, definition.village, seed);
  const random = createSeededRandom(hashLatticeSeed(seed, 1, VILLAGE_SITE_SEED_SALT));
  const footprint = growRect(layout.bounds, VILLAGE_CLEARING_MARGIN);
  const min_x = chunk_x * chunk_size + Math.floor(random() * chunk_size);
  const min_z = chunk_y * chunk_size + Math.floor(random() * chunk_size);
  const centre_x = min_x - footprint.min_x;
  const centre_z = min_z - footprint.min_z;
  const last_x = Math.floor((centre_x + footprint.max_x) / chunk_size);
  const last_y = Math.floor((centre_z + footprint.max_z) / chunk_size);
  let lowest = Number.POSITIVE_INFINITY;
  let highest = Number.NEGATIVE_INFINITY;
  for (let cy = chunk_y; cy <= last_y; cy++) {
    for (let cx = chunk_x; cx <= last_x; cx++) {
      const chunk: ICastleSiteChunk = ground(cx, cy);
      if (!chunk.buildable) {
        return null;
      }
      lowest = Math.min(lowest, chunk.base_cell_y);
      highest = Math.max(highest, chunk.top_cell_y);
    }
  }
  if (highest - lowest > max_rise) {
    return null;
  }
  return plan(definition, { seed, centre_x, centre_z, floor_y: Math.round((lowest + highest) / 2) });
}

/** The spawn town: centred on the world's spawn, its ground at the spawn plaza's level. */
export function planSpawnTown(
  definition: IVillageStructureDefinition,
  world_seed: number,
  floor_y: number,
): IStructurePlan {
  return plan(definition, { seed: villageSiteSeed(world_seed, 0, 0), centre_x: 0, centre_z: 0, floor_y });
}
