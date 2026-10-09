// dungeon-navigation.ts
//
// The ways round a dungeon for its monsters. A tile is walkable when a
// monster can stand on it at the floor's level: not a wall, not sunk (the
// moat), and not under something solid standing on the floor (a stair, the
// drawbridge's railing) — the drawbridge's planks count, flush with the
// floor, and a lintel overhead is no obstacle. For a tile a monster calls
// home, every walkable tile's distance from it in steps (a breadth-first
// field) gives the next step home from anywhere — round the walls and in
// through the gate rather than straight into them. Worked out once per
// layout and home, and kept.

import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  isDungeonWallTile,
  isTileOnDungeonMap,
  type DungeonTile,
  type IDungeonLayout,
} from "./DungeonLayout";
import { dungeonTileGround } from "./dungeon-layout-features";
import { walkDistancesFrom } from "./procedural/walk-distances";

/** A field's value for a tile no way leads home from. */
export const UNREACHABLE = -1 as const satisfies number;

interface INavigationCache {
  /** 1 for a tile a monster cannot stand on at the floor's level. */
  blocked: Uint8Array;
  fields: Map<number, Int32Array>;
}

const caches = new WeakMap<IDungeonLayout, INavigationCache>();

/** The solid feature blocks on each tile, by how many cells up they stand. */
function solidBlocksByTile(layout: IDungeonLayout): Map<number, Set<number>> {
  const solid = new Map<number, Set<number>>();
  for (const block of layout.features?.blocks ?? []) {
    if (!getBlockTypeDefinition(block.block_type).solid) {
      continue;
    }
    const index: number = block.tile[1] * layout.width + block.tile[0];
    const ups: Set<number> = solid.get(index) ?? new Set<number>();
    ups.add(block.up);
    solid.set(index, ups);
  }
  return solid;
}

/** The height a monster stands at on a floor tile: the ground, or the top of what is stacked on it from there. */
function standingLevel(layout: IDungeonLayout, ups: Set<number> | undefined, col: number, row: number): number {
  const ground: number = dungeonTileGround(layout, "STONE", col, row).level;
  if (!ups) {
    return ground;
  }
  let top: number = Math.min(...ups);
  if (top > ground + 1) {
    return ground; // only overhead: a lintel
  }
  while (ups.has(top)) {
    top += 1;
  }
  return Math.max(ground, top);
}

function cacheFor(layout: IDungeonLayout): INavigationCache {
  let cache: INavigationCache | undefined = caches.get(layout);
  if (!cache) {
    const solid = solidBlocksByTile(layout);
    const blocked = new Uint8Array(layout.width * layout.depth);
    for (let row = 0; row < layout.depth; row++) {
      for (let col = 0; col < layout.width; col++) {
        const index: number = row * layout.width + col;
        const walkable: boolean =
          !isDungeonWallTile(layout, col, row) && standingLevel(layout, solid.get(index), col, row) === 0;
        blocked[index] = walkable ? 0 : 1;
      }
    }
    cache = { blocked, fields: new Map() };
    caches.set(layout, cache);
  }
  return cache;
}

/** Whether a monster can stand on a tile at the floor's level. */
export function isDungeonTileWalkable(layout: IDungeonLayout, col: number, row: number): boolean {
  return isTileOnDungeonMap(layout, col, row) && cacheFor(layout).blocked[row * layout.width + col] === 0;
}

/** Every tile's distance in steps from `home` over the walkable tiles (`UNREACHABLE` where none leads). */
export function dungeonHomeField(layout: IDungeonLayout, home: DungeonTile): Int32Array {
  const cache: INavigationCache = cacheFor(layout);
  const key: number = home[1] * layout.width + home[0];
  let field: Int32Array | undefined = cache.fields.get(key);
  if (!field) {
    field = walkDistancesFrom({ width: layout.width, depth: layout.depth, walls: cache.blocked }, home);
    cache.fields.set(key, field);
  }
  return field;
}

/** A tile's value in a field (`UNREACHABLE` off the map). */
export function homeFieldAt(layout: IDungeonLayout, field: Int32Array, col: number, row: number): number {
  return isTileOnDungeonMap(layout, col, row) ? field[row * layout.width + col]! : UNREACHABLE;
}

/**
 * The next tile on the way home from `from`: the neighbour — diagonal ones
 * too, where both tiles beside the corner are walkable, so nobody cuts a
 * wall's corner — nearest home. Null at home, or where no way leads home.
 */
export function nextStepHome(layout: IDungeonLayout, field: Int32Array, from: DungeonTile): DungeonTile | null {
  const [col, row] = from;
  const here: number = homeFieldAt(layout, field, col, row);
  if (here <= 0) {
    return null;
  }
  let best: DungeonTile | null = null;
  let bestDistance: number = here;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dc === 0 && dr === 0) continue;
      const diagonal: boolean = dc !== 0 && dr !== 0;
      if (
        diagonal &&
        (!isDungeonTileWalkable(layout, col + dc, row) || !isDungeonTileWalkable(layout, col, row + dr))
      ) {
        continue;
      }
      const distance: number = homeFieldAt(layout, field, col + dc, row + dr);
      if (distance !== UNREACHABLE && distance < bestDistance) {
        bestDistance = distance;
        best = [col + dc, row + dr];
      }
    }
  }
  return best;
}
