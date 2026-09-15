// StructureType.ts
//
// The structures the world generator scatters across the land — a goblin
// camp around its campfire, a wizard's totem on its plinth — as data. Like
// every other registry, adding a structure is one entry: its block layout
// (what the generator builds), the mobs that garrison it (what the server
// spawns when a player comes near) and the numbers the wiki quotes. The
// biome generator decides where structures stand (see the `biome_v1`
// generator's `structures.ts`); the simulation's garrison step decides when
// their guards appear.

import type { BlockType } from "@/Blocks/BlockType";
import type { BlockCellPosition } from "@/Blocks/Block";
import type { MobTypeId } from "@/Combat/MobType";

export const structureTypeIds = [
  "goblin_camp",
  "wizard_totem",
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

export interface IStructureDefinition {
  readonly structure_id: StructureTypeId;
  readonly display_name: string;
  readonly description: string;
  /** The blocks the structure is built of, relative to its anchor cell. */
  readonly blocks: readonly IStructureBlock[];
  /**
   * Half-width (in cells) of the square around the anchor that belongs to
   * the structure: every block lies inside it, the generator keeps trees
   * and ground decorations out of it, and the anchor stays this far from
   * every chunk edge so the whole structure sits in one chunk.
   */
  readonly clear_radius: number;
  /**
   * How many chunks from the world spawn the generator keeps the structure
   * away: a chunk nearer than this to chunk (0, 0) never builds it. A
   * structure with a hostile garrison uses
   * `HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS` so the starting lands stay
   * quiet; a harmless one can set `0` and stand anywhere off the plaza.
   */
  readonly spawn_exclusion_chunk_radius: number;
  /** The mobs that appear to defend the structure when a player comes near. */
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

/** A structure the generator decided to build, and where. */
export interface IStructurePlan {
  readonly structure_id: StructureTypeId;
  /** The lattice cell at the structure's centre, resting on the surface. */
  readonly anchor: BlockCellPosition;
}

/** Canonical key of a structure site in the game state's `structure_sites`. */
export type StructureSiteKey = `${StructureTypeId}@${number},${number},${number}`;

export function structureSiteKey(plan: IStructurePlan): StructureSiteKey {
  const [x, y, z] = plan.anchor;
  return `${plan.structure_id}@${x},${y},${z}`;
}
