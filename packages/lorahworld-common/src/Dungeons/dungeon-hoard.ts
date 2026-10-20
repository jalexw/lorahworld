// dungeon-hoard.ts
//
// Where a cleared dungeon's hoard chest stands: on the floor tile nearest
// the way out — reached on foot, at least `DUNGEON_HOARD_MIN_STEPS` from
// it so the rift's approaches stay clear — that nothing else claims: not
// the exit arch's footprint or approaches, an arrival tile, a brazier, a
// monster's post or a block of the layout's own. It faces the rift, so
// whoever turns from the rift sees its latch. Pure and deterministic per
// layout; the simulation puts the chest there (see
// `GameState/simulation/dungeon/dungeon-hoard-chest.ts`).

import type { BlockFacing } from "@/Blocks/block-facing";
import type { DungeonTile, IDungeonLayout } from "./DungeonLayout";
import { dungeonHomeField, UNREACHABLE } from "./dungeon-navigation";
import { exitGateRoomTiles } from "./parse-dungeon-map";

/** The fewest steps from the exit tile the hoard stands. */
export const DUNGEON_HOARD_MIN_STEPS = 3 as const satisfies number;

function tileKey(col: number, row: number): string {
  return `${col},${row}`;
}

function claimedTiles(layout: IDungeonLayout): Set<string> {
  const claimed = new Set<string>();
  for (const [col, row] of [
    ...exitGateRoomTiles(layout.exit),
    ...layout.entry,
    ...layout.braziers,
    ...layout.monsters.map((monster) => monster.tile),
    ...(layout.features?.blocks ?? []).map((block) => block.tile),
  ]) {
    claimed.add(tileKey(col, row));
  }
  return claimed;
}

/** The tile the hoard chest stands on, or null in a map with nowhere for it. */
export function dungeonHoardTile(layout: IDungeonLayout): DungeonTile | null {
  const field: Int32Array = dungeonHomeField(layout, layout.exit);
  const claimed: Set<string> = claimedTiles(layout);
  let best: DungeonTile | null = null;
  let bestSteps: number = Infinity;
  for (let row = 0; row < layout.depth; row++) {
    for (let col = 0; col < layout.width; col++) {
      const steps: number = field[row * layout.width + col]!;
      if (
        steps === UNREACHABLE ||
        steps < DUNGEON_HOARD_MIN_STEPS ||
        steps >= bestSteps ||
        claimed.has(tileKey(col, row))
      ) {
        continue;
      }
      best = [col, row];
      bestSteps = steps;
    }
  }
  return best;
}

/** The way a chest on `tile` turns to face the exit tile. */
export function dungeonHoardFacing(layout: IDungeonLayout, tile: DungeonTile): BlockFacing {
  const dx: number = layout.exit[0] - tile[0];
  const dz: number = layout.exit[1] - tile[1];
  if (Math.abs(dx) > Math.abs(dz)) {
    return dx > 0 ? "east" : "west";
  }
  return dz > 0 ? "south" : "north";
}
