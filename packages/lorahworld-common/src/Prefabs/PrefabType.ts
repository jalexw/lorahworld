// PrefabType.ts
//
// Pre-made structures the map editor sets down whole (see `@/MapEditor`):
// the village built for the editor — houses (a cottage, a log cabin, a
// two-storey stone house), a barn, a well, a watchtower, a fenced animal
// pen and a wheat field, and the houses of thatch, plaster and brick (a
// thatched cottage, a two-storey brick house, a tavern), and what gives a
// village its character (a fountain for the square, a market stall, a
// windmill, a chapel, an apiary, a gazebo, a picket-fenced cottage garden),
// the open-air plots it sprawls out into its countryside with (an orchard,
// a vegetable garden, a hay yard, a lily pond, a graveyard, a village
// green, a lumber yard, a wayside shrine), and the town's own buildings (a
// narrow townhouse, a blacksmith, a bakery, a town hall, a stable, a
// storehouse) — and the structures the world
// generator builds — a goblin camp, a wizard's totem, an abandoned castle
// rolled from a seed — as blocks alone (no garrison comes with them). Like
// every other registry, adding one is an id here and a definition in
// `prefabs/`; the wire, the server's placement and the editor's palette
// walk the registry.
//
// A prefab is placed at an anchor — the cell its ground layer rests in,
// under its middle — turned a number of quarter turns, and (for a rolled
// one) from a seed. It claims its bounds from that ground layer up: the
// server clears whatever stood inside before laying its blocks, and
// whatever it builds beneath the ground layer (a foundation, a castle's
// plinth) replaces only the cells it fills.

import type { z as zod } from "zod";
import type { BlockCellPosition, WorldBlockDefinition } from "@/Blocks/Block";

export const prefabIds = [
  "cottage",
  "log_cabin",
  "stone_house",
  "barn",
  "water_well",
  "watchtower",
  "animal_pen",
  "wheat_field",
  "thatched_cottage",
  "brick_house",
  "tavern",
  "village_fountain",
  "market_stall",
  "windmill",
  "chapel",
  "apiary",
  "gazebo",
  "cottage_garden",
  "goblin_camp",
  "wizard_totem",
  "abandoned_castle",
  "orchard",
  "vegetable_garden",
  "hay_yard",
  "lily_pond",
  "graveyard",
  "village_green",
  "lumber_yard",
  "wayside_shrine",
  // The town's own buildings
  "townhouse",
  "blacksmith",
  "bakery",
  "town_hall",
  "stable",
  "storehouse",
] as const satisfies readonly string[];

export type PrefabId = (typeof prefabIds)[number];

export function isPrefabId(value: unknown): value is PrefabId {
  return typeof value === "string" && (prefabIds as readonly string[]).includes(value);
}

export function createPrefabIdSchema(z: typeof zod) {
  return z.enum(prefabIds);
}

/** Quarter turns a prefab can be placed at (clockwise seen from above). */
export const PREFAB_ROTATIONS = [0, 1, 2, 3] as const satisfies readonly number[];

export type PrefabRotation = (typeof PREFAB_ROTATIONS)[number];

/** Where and how a prefab is placed. */
export interface IPrefabPlacementContext {
  /** The cell its ground layer rests in, under its middle. */
  readonly anchor: BlockCellPosition;
  /** Quarter turns clockwise seen from above; 0 leaves its front facing south. */
  readonly rotation: PrefabRotation;
  /** What a rolled prefab is rolled from (ignored by the others). */
  readonly seed: number;
  /**
   * The cell resting on the ground under a column: what a foundation is
   * laid down to (never deeper than `MAX_PREFAB_FOUNDATION_DEPTH` below the
   * ground layer). Omitted, nothing is built beneath the ground layer.
   */
  readonly groundCellY?: (x: number, z: number) => number;
}

/** A box of cells, both corners inclusive. */
export interface IPrefabBounds {
  readonly min: BlockCellPosition;
  readonly max: BlockCellPosition;
}

/** A prefab as placed: its blocks in world cells, and the cells it claims. */
export interface IPrefabPlacement {
  readonly blocks: WorldBlockDefinition[];
  /** From the ground layer up to its top: cleared before it is built. */
  readonly bounds: IPrefabBounds;
}

export interface IPrefabDefinition {
  readonly prefab_id: PrefabId;
  readonly display_name: string;
  readonly description: string;
  /** Whether the seed changes what is built (a castle's layout, ruin and loot). */
  readonly seeded: boolean;
  /** The cells it would claim — cheap, for the editor's preview. */
  bounds(context: IPrefabPlacementContext): IPrefabBounds;
  /** Its blocks and bounds. */
  place(context: IPrefabPlacementContext): IPrefabPlacement;
}

/** How far below its ground layer a prefab's foundation (or plinth) reaches at most. */
export const MAX_PREFAB_FOUNDATION_DEPTH = 8 as const satisfies number;
