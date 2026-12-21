// StructureType.ts
//
// The structures the world generator scatters across the land — a goblin
// camp around its campfire, a wizard's totem on its plinth, an abandoned
// castle — as data. Like every other registry, adding a structure is one
// entry: its layout (what the generator builds), the mobs that garrison it
// (what the server spawns when a player comes near) and the numbers the
// wiki quotes. The biome generator decides where structures stand (see the
// `biome_v1` generator's `structures.ts`); the simulation's garrison step
// decides when their guards appear.
//
// A layout is one of three kinds. A `fixed` structure is the same blocks
// wherever it stands, small enough to sit inside one chunk (the camp, the
// totem). A `castle` is rolled afresh for every site from the site's seed
// (see `castle/`), spans several chunks and is raised on a plinth over the
// ground it finds; its plan carries everything the roll needs (`site`). A
// `village` is laid out afresh for every site from its seed too (see
// `@/Villages`) — a square, roads, houses and the villagers who give quests
// — on ground that follows the land; its plan carries its `village` site.

import type { BlockType } from "@/Blocks/BlockType";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { MobTypeId } from "@/Combat/MobType";
import type { IAbandonedCastleSpec } from "./castle/AbandonedCastleSpec";
import type { IVillageSpec } from "@/Villages/VillageSpec";
import type { BiomeId } from "@/Terrain/ChunkTerrainGenerator/biomes/biome-registry";
import type { IVillageGroundSketch } from "@/Villages/village-ground-sketch";

export const structureTypeIds = [
  "goblin_camp",
  "wizard_totem",
  "abandoned_castle",
  "village",
  "town",
] as const satisfies readonly string[];

export type StructureTypeId = (typeof structureTypeIds)[number];

export function isStructureTypeId(value: unknown): value is StructureTypeId {
  return (
    typeof value === "string" &&
    (structureTypeIds as readonly string[]).includes(value)
  );
}

/** One block of a structure, at an offset from its anchor cell. */
export interface IStructureBlock {
  /**
   * Cell offset from the anchor: `dx` / `dz` along the ground, `dy` up
   * from the surface cell (0 rests on the ground).
   */
  readonly offset: readonly [dx: number, dy: number, dz: number];
  readonly block_type: BlockType;
}

/** How many of a mob type stand guard at a structure. */
export interface IStructureGarrison {
  readonly mob_type_id: MobTypeId;
  readonly count: number;
}

interface IStructureDefinitionBase {
  readonly structure_id: StructureTypeId;
  readonly display_name: string;
  readonly description: string;
  /**
   * How many chunks from the world spawn the generator keeps the structure
   * away: a chunk nearer than this to chunk (0, 0) never builds it. A
   * structure with a hostile garrison uses
   * `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` so the starting lands stay
   * quiet; a harmless one can set `0` and stand anywhere off the plaza.
   */
  readonly spawn_exclusion_chunk_radius: number;
  /**
   * The mobs that appear to defend the structure when a player comes near
   * (none for an abandoned one).
   */
  readonly garrison: readonly IStructureGarrison[];
  /**
   * A living player closer than this (horizontally) to the anchor rouses
   * the garrison. Kept inside the server's chunk streaming distance so the
   * structure's blocks are standing before its guards appear.
   */
  readonly trigger_radius: number;
  /** How far from the anchor each guard appears (a ring around the structure). */
  readonly garrison_spawn_radius: number;
  /**
   * Once every guard has been slain, how long the structure stands empty
   * before a returning player finds it garrisoned again.
   */
  readonly respawn_seconds: number;
}

/** A structure that is the same blocks wherever it stands, inside one chunk. */
export interface IFixedStructureDefinition extends IStructureDefinitionBase {
  readonly layout: "fixed";
  /** The blocks the structure is built of, relative to its anchor cell. */
  readonly blocks: readonly IStructureBlock[];
  /**
   * Half-width (in cells) of the square around the anchor that belongs to
   * the structure: every block lies inside it, the generator keeps trees
   * and ground decorations out of it, and the anchor stays this far from
   * every chunk edge so the whole structure sits in one chunk.
   */
  readonly clear_radius: number;
}

/**
 * A castle rolled afresh for every site (see `castle/`): its footprint —
 * the castle and the open ground round it — spans several chunks and is
 * its clearing.
 */
export interface ICastleStructureDefinition extends IStructureDefinitionBase {
  readonly layout: "castle";
  readonly castle: IAbandonedCastleSpec;
}

/**
 * A village laid out afresh for every site (see `@/Villages`): its square,
 * roads and buildings span several chunks, on ground levelled for them.
 */
export interface IVillageStructureDefinition extends IStructureDefinitionBase {
  readonly layout: "village";
  readonly village: IVillageSpec;
}

export type IStructureDefinition =
  | IFixedStructureDefinition
  | ICastleStructureDefinition
  | IVillageStructureDefinition;

/**
 * Where a village stands: the seed its layout is rolled from, its centre
 * (the middle of its square) and the cell y the ground of its square rests
 * in — and, where the land it stands on is not level, a sketch of that
 * land for the rest of it to follow (see `@/Villages`'
 * `village-elevation.ts`).
 */
export interface IVillageSite {
  readonly seed: number;
  readonly centre_x: number;
  readonly centre_z: number;
  readonly floor_y: number;
  /**
   * Holds the village closer in than its spec's `max_extent` (in cells from
   * its centre, either way) where the land it may be built on ends sooner.
   */
  readonly max_extent?: number;
  /**
   * The biome its centre lies in: what grows in it (see `@/Villages`'
   * `flora/`); omitted — the spawn town, on its plaza — a green land's.
   */
  readonly biome?: BiomeId;
  /** The land under it as its planner sampled it; omitted, level at `floor_y` everywhere. */
  readonly ground?: IVillageGroundSketch;
}

/**
 * Where a rolled structure (a castle) stands and what its roll needs, so
 * its blocks are a pure function of its plan: the site's own seed, how its
 * layout is turned, its footprint, the level its floor is laid at and the
 * ground under it (which its plinth makes up).
 */
export interface IStructureSite {
  /** The site's own seed: its layout, its ruin and its loot are rolled from it. */
  readonly seed: number;
  /** Quarter turns clockwise (seen from above) of the layout; 0 has its gate facing south. */
  readonly rotation: number;
  /** The footprint: its north-west cell and its size along x and z (rotation applied). */
  readonly min_x: number;
  readonly min_z: number;
  readonly size_x: number;
  readonly size_z: number;
  /** The cell y of the castle's paving, resting on the highest ground under the footprint. */
  readonly floor_y: number;
  /**
   * The ground under the footprint, chunk by chunk: the cell y resting on
   * each chunk's surface at its lowest point (row-major, `columns` chunks
   * along x from `chunk_x`, `rows` along z from `chunk_y`).
   */
  readonly ground: IStructureSiteGround;
}

export interface IStructureSiteGround {
  readonly chunk_size: number;
  readonly chunk_x: number;
  readonly chunk_y: number;
  readonly columns: number;
  readonly rows: number;
  readonly cell_y: readonly number[];
}

/** A structure the generator decided to build, and where. */
export interface IStructurePlan {
  readonly structure_id: StructureTypeId;
  /** The lattice cell at the structure's centre, resting on the surface (a castle's: on its floor). */
  readonly anchor: BlockCellPosition;
  /** Set for a rolled structure (a castle): everything its roll needs. */
  readonly site?: IStructureSite;
  /** Set for a village: where it stands and what its layout is rolled from. */
  readonly village?: IVillageSite;
}

/** Canonical key of a structure site in the game state's `structure_sites`. */
export type StructureSiteKey = `${StructureTypeId}@${number},${number},${number}`;

export function structureSiteKey(plan: IStructurePlan): StructureSiteKey {
  const [x, y, z] = plan.anchor;
  return `${plan.structure_id}@${x},${y},${z}`;
}
