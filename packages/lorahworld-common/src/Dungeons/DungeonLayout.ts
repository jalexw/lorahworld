// DungeonLayout.ts
//
// A dungeon's map resolved to tiles — whichever way it was made (drawn by
// hand or rolled from a seed), this is what the terrain generator builds
// and what the simulation reads to know where adventurers arrive, where
// each monster stands and where the exit rift opens. One tile is one block
// column; tile (col, row) is the world cell column
// (DUNGEON_ORIGIN_X + col, DUNGEON_ORIGIN_Z + row), and the floor is the
// terrain surface at DUNGEON_FLOOR_Y.

import type { BlockCellPosition } from "@/Blocks/Block";
import { blockCellCenter } from "@/Blocks/Block";
import type { MobTypeId } from "@/Combat/MobType";
import type { IDungeonLayoutFeatures } from "./dungeon-layout-features";

/** World cell column of the map's north-west tile. */
export const DUNGEON_ORIGIN_X = 0 as const satisfies number;
export const DUNGEON_ORIGIN_Z = 0 as const satisfies number;
/** The height of a dungeon's floor (the walls rise from it). */
export const DUNGEON_FLOOR_Y = 0 as const satisfies number;

/** A tile of a dungeon map: [column (x), row (z)]. */
export type DungeonTile = readonly [col: number, row: number];

/**
 * One monster of a dungeon's roster: where it is posted and what it is.
 * `spawn_id` is its index in the roster — stable for a given layout, so a
 * dungeon's progress (which monsters are dead) can be saved as ids and
 * survive the dungeon world being unloaded and booted again.
 */
export interface IDungeonMonsterSpawn {
  readonly spawn_id: number;
  readonly mob_type_id: MobTypeId;
  readonly tile: DungeonTile;
  /**
   * Whether it is one of the dungeon's bosses (the monster guarding the
   * way out) — the ones a `slay_bosses` objective asks to be slain.
   */
  readonly boss: boolean;
}

/** A rectangle of tiles: `width` × `depth` from (col, row). */
export interface IDungeonTileArea {
  readonly col: number;
  readonly row: number;
  readonly width: number;
  readonly depth: number;
}

export interface IDungeonLayout {
  readonly width: number;
  readonly depth: number;
  /** 1 for a wall tile, 0 for floor; index `row * width + col`. */
  readonly walls: Uint8Array;
  /** The floor tiles adventurers arrive (and respawn) on. */
  readonly entry: readonly DungeonTile[];
  /** The tile the exit rift opens on (its arch spans x, see dungeon-gate). */
  readonly exit: DungeonTile;
  readonly monsters: readonly IDungeonMonsterSpawn[];
  /** Floor tiles a brazier (a CAMPFIRE block) burns on. */
  readonly braziers: readonly DungeonTile[];
  /**
   * What a richer dungeon (the castle) builds beyond plain walls and floor:
   * walls of other heights and blocks, floor at other levels (a moat), and
   * blocks laid about (see `dungeon-layout-features.ts`). Absent for the
   * plain dungeons.
   */
  readonly features?: IDungeonLayoutFeatures;
  /**
   * Where the dungeon's monsters keep to while they are after nobody: a
   * castle's walls. One outside it (lured out by a player) walks back in
   * once it gives up, and wandering never takes one out. Absent: they keep
   * only to their leash.
   */
  readonly monster_area?: IDungeonTileArea;
}

/** Whether a tile lies inside an area. */
export function isTileInDungeonArea(area: IDungeonTileArea, col: number, row: number): boolean {
  return col >= area.col && row >= area.row && col < area.col + area.width && row < area.row + area.depth;
}

/** Whether a tile lies on the map at all. */
export function isTileOnDungeonMap(
  layout: Pick<IDungeonLayout, "width" | "depth">,
  col: number,
  row: number,
): boolean {
  return col >= 0 && row >= 0 && col < layout.width && row < layout.depth;
}

/** Whether a tile is wall; everything off the map counts as wall. */
export function isDungeonWallTile(
  layout: Pick<IDungeonLayout, "width" | "depth" | "walls">,
  col: number,
  row: number,
): boolean {
  if (!isTileOnDungeonMap(layout, col, row)) {
    return true;
  }
  return layout.walls[row * layout.width + col] === 1;
}

/** The map tile over a world cell column (it may lie off the map). */
export function worldCellToDungeonTile(x: number, z: number): DungeonTile {
  return [x - DUNGEON_ORIGIN_X, z - DUNGEON_ORIGIN_Z];
}

/** The floor-level world cell of a tile (the cell resting on the floor). */
export function dungeonTileFloorCell(tile: DungeonTile): BlockCellPosition {
  return [tile[0] + DUNGEON_ORIGIN_X, DUNGEON_FLOOR_Y, tile[1] + DUNGEON_ORIGIN_Z];
}

/** World position of a tile's centre on the floor. */
export function dungeonTileCentre(
  tile: DungeonTile,
): [x: number, y: number, z: number] {
  return [
    blockCellCenter(tile[0] + DUNGEON_ORIGIN_X),
    DUNGEON_FLOOR_Y,
    blockCellCenter(tile[1] + DUNGEON_ORIGIN_Z),
  ];
}

/** The world-space box the map covers (min inclusive, max exclusive). */
export function dungeonWorldBounds(
  layout: Pick<IDungeonLayout, "width" | "depth">,
): { min_x: number; min_z: number; max_x: number; max_z: number } {
  return {
    min_x: DUNGEON_ORIGIN_X,
    min_z: DUNGEON_ORIGIN_Z,
    max_x: DUNGEON_ORIGIN_X + layout.width,
    max_z: DUNGEON_ORIGIN_Z + layout.depth,
  };
}

/** How many floor tiles the map has (for tests and the wiki). */
export function countDungeonFloorTiles(layout: IDungeonLayout): number {
  let floor = 0;
  for (const tile of layout.walls) {
    if (tile === 0) {
      floor += 1;
    }
  }
  return floor;
}
