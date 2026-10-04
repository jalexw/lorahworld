// CastleBuild.ts
//
// What the pieces of an abandoned castle's builder share: the rolled
// layout, the site, and an `emit` that collects blocks in layout space
// (tile column / row, a cell y, a facing towards the layout's south) for
// `castle-blocks.ts` to turn onto the site.

import type { BlockType } from "@/Blocks/BlockType";
import type { BlockFacing } from "@/Blocks/block-facing";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import type { IDungeonWallColumn } from "@/Dungeons/dungeon-layout-features";
import type { IStructureSite } from "../StructureType";
import type { IAbandonedCastleSpec } from "./AbandonedCastleSpec";
import type { IAbandonedCastleLayout } from "./castle-layout";

export interface ICastleTileBlock {
  readonly col: number;
  readonly row: number;
  readonly y: number;
  readonly block_type: BlockType;
  /** For a stair or a chest: which way its front faces, in the layout. */
  readonly facing?: BlockFacing;
  readonly contents?: readonly (IInventoryItem | null)[];
}

export interface ICastleBuild {
  readonly spec: IAbandonedCastleSpec;
  readonly layout: IAbandonedCastleLayout;
  readonly site: IStructureSite;
  /** The cell y resting on the ground under a layout tile. */
  groundY(col: number, row: number): number;
  /** Whether a layout tile is a wall. */
  isWall(col: number, row: number): boolean;
  /** How a wall tile is built (its height, parapet and merlon), or undefined for a floor tile. */
  wallColumnAt(col: number, row: number): IDungeonWallColumn | undefined;
  /** Collect a block (a later one in the same cell replaces it). */
  emit(block: ICastleTileBlock): void;
  /** The block emitted in a cell so far, if any. */
  blockAt(col: number, row: number, y: number): BlockType | undefined;
  /** Floor tiles spoken for by furniture: no paving gaps, rubble or other furniture there. */
  readonly taken: Set<string>;
}

export const tileKey = (col: number, row: number): string => `${col},${row}`;

/** The courses a wall tile stands above the floor, its merlon not counted. */
export function wallCourses(column: IDungeonWallColumn): number {
  return column.merlon ? column.height - 1 : column.height;
}
