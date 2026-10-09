// castle-site.ts
//
// Where an abandoned castle stands: given the chunk that rolled one and a
// view of the ground (which chunks may be built on, and how high each one
// lies), roll the site — its layout, which way it is turned, where in the
// chunk its footprint starts — and keep it only if the ground under the
// whole footprint is buildable and level enough for a plinth to make up.
// Pure: the same seed and ground always plan the same site.

import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { ICastleStructureDefinition, IStructurePlan, IStructureSite } from "../StructureType";
import { abandonedCastleMaxExtent, rollAbandonedCastleLayout } from "./castle-layout";
import { rotatedCastleSize } from "./castle-transform";

/** Salts the world's seed into each castle site's own. */
const CASTLE_SITE_SEED_SALT = 0x5173_ca57 as const satisfies number;

/** One chunk of ground, as a castle's planner sees it. */
export interface ICastleSiteChunk {
  /** Land a castle may stand on: not water, not the spawn plaza, far enough from spawn. */
  readonly buildable: boolean;
  /** The cell y resting on the chunk's surface at its lowest point... */
  readonly base_cell_y: number;
  /** ...and at its highest (they differ on a ramp). */
  readonly top_cell_y: number;
}

export type TCastleSiteGround = (chunk_x: number, chunk_y: number) => ICastleSiteChunk;

/** The seed of the castle site a chunk would roll. */
export function castleSiteSeed(world_seed: number, chunk_x: number, chunk_y: number): number {
  return hashLatticeSeed((world_seed + CASTLE_SITE_SEED_SALT) >>> 0, chunk_x, chunk_y);
}

/**
 * The most chunks a castle's footprint spans along x or z — how far back a
 * chunk looks for the castles that might cover it.
 */
export function castleSiteSpanChunks(
  definition: ICastleStructureDefinition,
  chunk_size: number,
): number {
  return Math.ceil((chunk_size - 1 + abandonedCastleMaxExtent(definition.castle)) / chunk_size);
}

/**
 * The castle a chunk would build, footprint starting inside it, or null
 * when the ground under it will not take one: any chunk it covers
 * unbuildable, or the ground falling further below its highest point than
 * the plinth makes up.
 */
export function planCastleSite(
  definition: ICastleStructureDefinition,
  world_seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  ground: TCastleSiteGround,
): IStructurePlan | null {
  const seed: number = castleSiteSeed(world_seed, chunk_x, chunk_y);
  const { plan } = rollAbandonedCastleLayout(definition.castle, seed);
  const random = createSeededRandom(hashLatticeSeed(seed, 1, CASTLE_SITE_SEED_SALT));
  const rotation: number = Math.floor(random() * 4);
  const [size_x, size_z] = rotatedCastleSize(plan.width, plan.depth, rotation);
  const min_x: number = chunk_x * chunk_size + Math.floor(random() * chunk_size);
  const min_z: number = chunk_y * chunk_size + Math.floor(random() * chunk_size);
  const columns: number = Math.floor((min_x + size_x - 1) / chunk_size) - chunk_x + 1;
  const rows: number = Math.floor((min_z + size_z - 1) / chunk_size) - chunk_y + 1;
  const cell_y: number[] = [];
  let floor_y: number = Number.NEGATIVE_INFINITY;
  let lowest: number = Number.POSITIVE_INFINITY;
  for (let dy = 0; dy < rows; dy++) {
    for (let dx = 0; dx < columns; dx++) {
      const chunk: ICastleSiteChunk = ground(chunk_x + dx, chunk_y + dy);
      if (!chunk.buildable) {
        return null;
      }
      cell_y.push(chunk.base_cell_y);
      floor_y = Math.max(floor_y, chunk.top_cell_y);
      lowest = Math.min(lowest, chunk.base_cell_y);
    }
  }
  if (floor_y - lowest > definition.castle.max_foundation_levels) {
    return null;
  }
  const site: IStructureSite = {
    seed,
    rotation,
    min_x,
    min_z,
    size_x,
    size_z,
    floor_y,
    ground: { chunk_size, chunk_x, chunk_y, columns, rows, cell_y },
  };
  return {
    structure_id: definition.structure_id,
    anchor: [min_x + Math.floor(size_x / 2), floor_y + 1, min_z + Math.floor(size_z / 2)],
    site,
  };
}

/** The cell y resting on the ground under a cell of a site's footprint. */
export function castleSiteGroundCellY(site: IStructureSite, x: number, z: number): number {
  const { ground } = site;
  const dx: number = Math.floor(x / ground.chunk_size) - ground.chunk_x;
  const dy: number = Math.floor(z / ground.chunk_size) - ground.chunk_y;
  const index: number =
    Math.min(ground.rows - 1, Math.max(0, dy)) * ground.columns +
    Math.min(ground.columns - 1, Math.max(0, dx));
  return ground.cell_y[index] ?? site.floor_y;
}

/** Whether a cell lies inside a site's footprint. */
export function isCellInCastleSite(site: IStructureSite, x: number, z: number): boolean {
  return (
    x >= site.min_x &&
    z >= site.min_z &&
    x < site.min_x + site.size_x &&
    z < site.min_z + site.size_z
  );
}

/**
 * A castle as it would stand on level ground (for the wiki's typical block
 * counts and the tests): the site the chunk at the origin would roll for
 * `world_seed` if every chunk round it were flat buildable land.
 */
export function sampleCastleSite(
  definition: ICastleStructureDefinition,
  world_seed: number,
  chunk_size: number,
): IStructurePlan {
  const flat: TCastleSiteGround = () => ({ buildable: true, base_cell_y: 0, top_cell_y: 0 });
  const plan = planCastleSite(definition, world_seed, 0, 0, chunk_size, flat);
  if (!plan) {
    throw new Error(`A castle could not be planned on level ground: '${definition.structure_id}'`);
  }
  return plan;
}
