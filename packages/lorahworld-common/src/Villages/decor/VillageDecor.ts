// VillageDecor.ts
//
// What a village's decor is: blocks laid over its plan by passes, one kind
// of decor each (lamp posts, footpaths, yards, clutter…), listed in order in
// `registry.ts`. A pass reads the village through its context and lays its
// blocks, surfaces and kept-clear cells through it too; the context refuses
// whatever a cell may not take (`decor-context.ts` has the rules), so a pass
// may try any cell and go on.

import type { BlockFacing } from "@/Blocks/block-facing";
import type { BlockType } from "@/Blocks/BlockType";
import type { TerrainType } from "@/Terrain";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillageLot, IVillagePlan, IVillageRoad } from "../VillageLayout";
import type { IVillageSpec } from "../VillageSpec";
import type { IVillageBuilding, IVillageDoorstep } from "../village-building";
import type { TVillageCellUse } from "../village-cells";
import type { IVillageRect } from "../village-rect";

/** A block of decor, in cells from the village's centre. */
export interface IVillageDecorBlock {
  readonly block_type: BlockType;
  readonly x: number;
  readonly z: number;
  /** Cells above the cell resting on the ground (0 stands on the ground). */
  readonly dy: number;
  /** An orientable block's front. */
  readonly facing?: BlockFacing;
  /** How far a growing block has grown. */
  readonly growth_stage?: number;
  /** The cell whose ground it rests on, where a thing of several columns must sit at one level; its own by default. */
  readonly rest_x?: number;
  readonly rest_z?: number;
}

/** A block as laid: with the pass that laid it. */
export interface IVillageLaidDecorBlock extends IVillageDecorBlock {
  readonly pass_id: string;
}

/** The uses of open ground: walked on, so only a pass that says so may stand anything on it. */
export type TVillageOpenGround = Extract<TVillageCellUse, "square" | "road" | "lane" | "trail" | "path">;

export interface IVillageDecorContext {
  readonly spec: IVillageSpec;
  readonly plan: IVillagePlan;
  /** The pass's own random stream: no other pass shifts its rolls. */
  readonly random: TSeededRandom;

  /** What a cell is used for so far. */
  usageAt(x: number, z: number): TVillageCellUse;
  /** Whether this pass could stand a block on the ground of a cell now. */
  isFree(x: number, z: number): boolean;
  /** The building, plot, stall or centrepiece whose claimed cells hold a cell. */
  buildingAt(x: number, z: number): IVillageBuilding | null;
  /** The cell just before a building's door, and the way out from it. */
  doorstep(building: IVillageBuilding): IVillageDoorstep;
  /** A lot's ground: its building, the level cell round it, and its front yard out to the street. */
  lotRect(lot: IVillageLot): IVillageRect;
  /** The street nearest a cell. */
  nearestRoad(x: number, z: number): { road: IVillageRoad; distance: number } | null;
  /** Whether a cell lies just off a street, beside it. */
  isAtRoadEdge(x: number, z: number): boolean;
  /** Whether a cell lies within `reach` cells (2 by default) of any building's doorstep. */
  isBeforeDoor(x: number, z: number, reach?: number): boolean;
  /** Whether a cell lies within `reach` cells (1 by default) of a villager's spot. */
  isNearVillager(x: number, z: number, reach?: number): boolean;

  /** Lay a block; false (and nothing laid) where the cell may not take it. */
  put(block: IVillageDecorBlock): boolean;
  /** Lay a thing of several blocks: all of them, or none. */
  putAll(blocks: readonly IVillageDecorBlock[]): boolean;
  /** Make a cell's ground of something else; false where it may not be. */
  surface(x: number, z: number, terrain_type: TerrainType): boolean;
  /** Keep a free cell clear of every later pass; false where it is not free. */
  reserve(x: number, z: number): boolean;
}

export interface IVillageDecorPass {
  /** Seeds its random stream: changing it re-rolls it. */
  readonly pass_id: string;
  /** The open ground it may stand things on besides the free ground every pass may; none by default. */
  readonly stands_on?: readonly TVillageOpenGround[];
  /** Whether it may hang blocks above open ground, VILLAGE_OVERHEAD_CLEARANCE or more up (bunting over a lane). */
  readonly hangs_over?: boolean;
  run(context: IVillageDecorContext): void;
}
