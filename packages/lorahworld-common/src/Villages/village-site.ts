// village-site.ts
//
// Where a village stands, and what follows: its footprint — the square of
// ground it may build on, as far as its kind sprawls, and a margin of open
// ground round that — the chunks it covers, and its layout (rolled from the
// site's seed, inside the footprint; `villageClearing` is the part of it
// the layout really builds on).
// A rolled village (`village`) has its footprint start in the chunk that
// rolled it and is kept only where the land under it will take it — dry,
// gentle and not rising further than it can follow — carrying a sketch of
// that land for its ground to follow (`village-elevation.ts`); the spawn
// town (`town`) stands on the spawn plaza at its centre. Siting a village
// never lays it out: the generators weigh many a site that is never built.
// Pure.

import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type {
  IStructurePlan,
  IVillageSite,
  IVillageStructureDefinition,
} from "@/Structures/StructureType";
import { rollVillageLayout, type IVillageLayout } from "./village-layout";
import { sketchVillageGround } from "./village-ground-sketch";
import { chunksUnder, surveyRollingLand, surveyTerracedLand, type TVillageLand } from "./village-land";
import { growRect, translateRect, type IVillageRect } from "./village-rect";

/** Open ground kept round everything a village builds: no tree grows in it, and the village shapes it too. */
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
  return rollVillageLayout(definition.structure_id, definition.village, site.seed, site.max_extent, site.biome);
}

/** The farthest a village's footprint reaches from its centre, either way: as far as its kind may build, and its clearing. */
export function villageMaxReach(definition: IVillageStructureDefinition): number {
  return definition.village.max_extent + VILLAGE_CLEARING_MARGIN;
}

/** How far a planned village's footprint reaches from its centre: its kind's reach, or less where its site holds it in. */
export function villageSiteReach(
  definition: IVillageStructureDefinition,
  site: Pick<IVillageSite, "max_extent">,
): number {
  return Math.min(definition.village.max_extent, site.max_extent ?? definition.village.max_extent) + VILLAGE_CLEARING_MARGIN;
}

/**
 * A village's footprint in world cells: the square of ground it may build
 * on and shapes, whatever its layout makes of it — so a site is weighed
 * without laying a village out.
 */
export function villageSiteFootprint(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageRect {
  const reach = villageSiteReach(definition, site);
  return {
    min_x: site.centre_x - reach,
    min_z: site.centre_z - reach,
    max_x: site.centre_x + reach,
    max_z: site.centre_z + reach,
  };
}

/**
 * The ground a village keeps clear, in world cells: all its layout builds,
 * and a margin of open ground round it. No wild tree grows here; beyond
 * it, out to the footprint's edge, the woods come back.
 */
export function villageClearing(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageRect {
  const layout = villagePlanLayout(definition, site);
  return translateRect(growRect(layout.bounds, VILLAGE_CLEARING_MARGIN), site.centre_x, site.centre_z);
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
 * How many cells into its chunk a village's footprint may start, along x
 * or z: anywhere in it, unless the village must keep within `span` cells
 * of the chunk's own start — then only so far in that the widest a village
 * of its kind grows still ends inside them (in the chunk's first cell at
 * least: a kind wider than its span cannot be held to it).
 */
export function villageSiteStartRange(
  definition: IVillageStructureDefinition,
  chunk_size: number,
  span?: number,
): number {
  if (span === undefined) {
    return chunk_size;
  }
  const widest = villageMaxReach(definition) * 2 + 1;
  return Math.min(chunk_size, Math.max(1, span - widest + 1));
}

/**
 * The village a chunk would build, footprint starting inside it, or null
 * when the land will not take one: a chunk it covers unbuildable, or its
 * ground too low, too steep or rising too far for it to follow (on
 * terraced land: not all level). Its square lies at the land's level there.
 * With a `span`, all of its footprint lies within that many cells of the
 * chunk's start, either way — what keeps it off whatever the chunks beyond
 * build (see `villageSiteStartRange`).
 */
export function planVillageSite(
  definition: IVillageStructureDefinition,
  world_seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  land: TVillageLand,
  span?: number,
): IStructurePlan | null {
  const seed = villageSiteSeed(world_seed, chunk_x, chunk_y);
  const random = createSeededRandom(hashLatticeSeed(seed, 1, VILLAGE_SITE_SEED_SALT));
  const reach = villageMaxReach(definition);
  const start_range = villageSiteStartRange(definition, chunk_size, span);
  const centre_x = chunk_x * chunk_size + Math.floor(random() * start_range) + reach;
  const centre_z = chunk_y * chunk_size + Math.floor(random() * start_range) + reach;
  const footprint = villageSiteFootprint(definition, { seed, centre_x, centre_z, floor_y: 0 });
  const chunks = chunksUnder(footprint, chunk_size);
  if (land.kind === "terraced") {
    const floor = surveyTerracedLand(land, chunks);
    return floor && plan(definition, { seed, centre_x, centre_z, ...floor });
  }
  if (!chunks.every(([cx, cy]) => land.isBuildable(cx, cy))) {
    return null;
  }
  const h = definition.village.square_half_size;
  const square: IVillageRect = { min_x: centre_x - h, min_z: centre_z - h, max_x: centre_x + h, max_z: centre_z + h };
  const survey = surveyRollingLand(land, footprint, square);
  return survey && plan(definition, { seed, centre_x, centre_z, ...survey });
}

/** The ground a world gives its spawn town. */
export interface ISpawnTownGround {
  /** The level of its square: the spawn plaza's. */
  readonly floor_y: number;
  /** The farthest from the centre, either way, it may build. */
  readonly max_extent: number;
  /**
   * The land under and round the plaza for it to follow, given its
   * footprint (in world cells); omitted, level at `floor_y` everywhere.
   */
  heightAt?(x: number, z: number, footprint: IVillageRect): number;
}

/** The spawn town: centred on the world's spawn, its square at the spawn plaza's level. */
export function planSpawnTown(
  definition: IVillageStructureDefinition,
  world_seed: number,
  { floor_y, max_extent, heightAt }: ISpawnTownGround,
): IStructurePlan {
  const site: IVillageSite = {
    seed: villageSiteSeed(world_seed, 0, 0),
    centre_x: 0,
    centre_z: 0,
    floor_y,
    max_extent,
  };
  if (!heightAt) {
    return plan(definition, site);
  }
  const footprint = villageSiteFootprint(definition, site);
  const ground = sketchVillageGround(footprint, (x, z) => heightAt(x, z, footprint));
  return plan(definition, { ...site, ground });
}
