// dungeon-layout-features.ts
//
// The extras a richer dungeon lays out on top of the plain walls-and-floor
// map (the castle's moat, towers and furniture), and how the terrain
// generator reads them. A plain dungeon has none: every wall tile is a
// column of the dungeon's own wall block, its own wall height tall, and
// every floor tile is its floor terrain at DUNGEON_FLOOR_Y.
//
// - `wall_columns`: wall tiles built of another (unbreakable) wall block or
//   to another height — a tower standing taller than the curtain wall, the
//   cavern rock round the map's rim — crowned with another block (a
//   battlement) or pierced by a passage (the wall walk through a tower).
// - `ground`: rectangles of floor at another level or of another ground —
//   a moat of water sunk below the banks, a gravel courtyard. Later patches
//   lie over earlier ones; they only ever reshape floor tiles (a wall
//   always stands on the dungeon's floor level).
// - `blocks`: blocks laid besides the walls — the drawbridge's planks, a
//   throne, a carpet runner, the lintel over a gate, a flight of stairs —
//   at any height over their tile, facing a way when they are orientable.

import type { BlockType } from "@/Blocks/BlockType";
import type { BlockFacing } from "@/Blocks/block-facing";
import type { TerrainType } from "@/Terrain";
import {
  isDungeonWallTile,
  isTileOnDungeonMap,
  type DungeonTile,
  type IDungeonLayout,
} from "./DungeonLayout";

/**
 * How a wall tile is built when it is not the dungeon's plain wall. A
 * dungeon's columns are always one of its unbreakable wall blocks (the
 * `DUNGEON_WALL_BLOCK_TYPES`); the castle builder is shared with the
 * overworld's abandoned castles, whose stone is anyone's to quarry, so the
 * type is any block.
 */
export interface IDungeonWallColumn {
  readonly block_type: BlockType;
  /** Blocks tall, from the floor up. */
  readonly height: number;
  /** On the crenellated edge of a wall's top (see `buildCastleWall`). */
  readonly parapet?: true;
  /** A merlon: a parapet tile standing a block taller than the wall. */
  readonly merlon?: true;
  /** A block laid on the column's top (a battlement along a parapet). */
  readonly crown?: BlockType;
  /**
   * Courses left open through the column, counted from the floor:
   * `[from, to)` — the wall walk's passage through a tower.
   */
  readonly passage?: readonly [from: number, to: number];
}

/** A rectangle of floor tiles at another level or of another ground. */
export interface IDungeonGroundPatch {
  readonly col: number;
  readonly row: number;
  readonly width: number;
  readonly depth: number;
  /** Height levels above (positive) or below (negative) the dungeon's floor. */
  readonly level: number;
  readonly terrain_type: TerrainType;
}

/** A block laid on the map besides its walls. */
export interface IDungeonFeatureBlock {
  readonly block_type: BlockType;
  readonly tile: DungeonTile;
  /** Cells above the floor: 0 rests on it, -1 is sunk just below it. */
  readonly up: number;
  /** For an orientable block (a stair): which way its front faces. */
  readonly facing?: BlockFacing;
}

export interface IDungeonLayoutFeatures {
  /** Tile index (`row * width + col`) → how that wall tile is built. */
  readonly wall_columns: ReadonlyMap<number, IDungeonWallColumn>;
  readonly ground: readonly IDungeonGroundPatch[];
  readonly blocks: readonly IDungeonFeatureBlock[];
}

/** The ground of one tile: its level and what it is made of. */
export interface IDungeonTileGround {
  readonly level: number;
  readonly terrain_type: TerrainType;
}

interface IResolvedGround {
  readonly levels: Int8Array;
  readonly types: readonly (TerrainType | null)[];
}

const resolvedGround = new WeakMap<IDungeonLayout, IResolvedGround>();

/** Every floor tile's patched level and ground, worked out once per layout. */
function resolveGround(layout: IDungeonLayout): IResolvedGround {
  const cached: IResolvedGround | undefined = resolvedGround.get(layout);
  if (cached) {
    return cached;
  }
  const levels = new Int8Array(layout.width * layout.depth);
  const types: (TerrainType | null)[] = new Array(layout.width * layout.depth).fill(null);
  for (const patch of layout.features?.ground ?? []) {
    for (let row = patch.row; row < patch.row + patch.depth; row++) {
      for (let col = patch.col; col < patch.col + patch.width; col++) {
        if (!isTileOnDungeonMap(layout, col, row) || isDungeonWallTile(layout, col, row)) {
          continue;
        }
        levels[row * layout.width + col] = patch.level;
        types[row * layout.width + col] = patch.terrain_type;
      }
    }
  }
  const resolved: IResolvedGround = { levels, types };
  resolvedGround.set(layout, resolved);
  return resolved;
}

/**
 * The ground under a tile: a ground patch's, or the dungeon's own floor at
 * level 0 (walls and tiles off the map included).
 */
export function dungeonTileGround(
  layout: IDungeonLayout,
  floor_terrain_type: TerrainType,
  col: number,
  row: number,
): IDungeonTileGround {
  if (!layout.features || !isTileOnDungeonMap(layout, col, row)) {
    return { level: 0, terrain_type: floor_terrain_type };
  }
  const { levels, types } = resolveGround(layout);
  const index: number = row * layout.width + col;
  return { level: levels[index] ?? 0, terrain_type: types[index] ?? floor_terrain_type };
}

/** How a wall tile is built: its own column, or the dungeon's plain wall. */
export function dungeonWallColumnAt(
  layout: IDungeonLayout,
  plain: IDungeonWallColumn,
  col: number,
  row: number,
): IDungeonWallColumn {
  if (!layout.features || !isTileOnDungeonMap(layout, col, row)) {
    return plain;
  }
  return layout.features.wall_columns.get(row * layout.width + col) ?? plain;
}

/** Whether the layout reshapes any of its floor (so its chunks need more than one flat). */
export function hasDungeonGroundPatches(layout: IDungeonLayout): boolean {
  return (layout.features?.ground.length ?? 0) > 0;
}
