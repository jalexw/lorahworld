// castle-floor.ts
//
// An abandoned castle's plinth and paving: under the whole walled area the
// ground is made up with cobblestone to one level (the highest ground the
// site found), and paved over — cobbles in the courtyards, dressed stone in
// the keep — with a stone here and there lifted out of it, and grass
// pushing up where the paving lies straight on the earth. Before the gate a
// flight of stone stairs runs down to the ground.

import type { ITileRect } from "@/Dungeons/castle/castle-geometry";
import { isInRect, rectTiles } from "@/Dungeons/castle/castle-geometry";
import { CASTLE_GATE_WIDTH } from "@/Dungeons/castle/castle-plan";
import { CASTLE_PAVING_GAP_CHANCE, castlePavingRoll } from "./castle-masonry";
import { tileKey, type ICastleBuild } from "./CastleBuild";

/** Cobblestone from the ground up to (not including) `top`. */
function foundation(build: ICastleBuild, col: number, row: number, top: number): void {
  for (let y = build.groundY(col, row); y < top; y++) {
    build.emit({ col, row, y, block_type: "COBBLESTONE" });
  }
}

/** The plinth under the walled area, and its paving. */
export function buildCastleFloor(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { floor_y, seed } = build.site;
  const keep: ITileRect = plan.keep;
  for (const [col, row] of rectTiles(plan.castle)) {
    foundation(build, col, row, floor_y);
    if (build.isWall(col, row)) {
      continue; // the wall's own plinth course is the wall builder's
    }
    const lifted: boolean =
      !build.taken.has(tileKey(col, row)) &&
      castlePavingRoll(seed, col, row) < CASTLE_PAVING_GAP_CHANCE;
    if (!lifted) {
      build.emit({
        col,
        row,
        y: floor_y,
        block_type: isInRect(keep, col, row) ? "STONE_BRICKS" : "COBBLESTONE",
      });
    } else if (build.groundY(col, row) === floor_y && castlePavingRoll(seed, col, row, 1) < 0.6) {
      // Earth showing through the gap: a tuft of grass has found it
      build.emit({ col, row, y: floor_y, block_type: "TALL_GRASS" });
    }
  }
}

/**
 * The flight of stairs before the gate: one step down per row out from the
 * walls, from the paving's level until the next would be buried, each on
 * cobblestone made up from the ground.
 */
export function buildCastleGateStairs(build: ICastleBuild): void {
  const { plan } = build.layout;
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  const first_row: number = plan.castle.row + plan.castle.depth;
  for (let col = plan.gate_col - half; col <= plan.gate_col + half; col++) {
    for (let step = 0; ; step++) {
      const row: number = first_row + step;
      const y: number = build.site.floor_y - step;
      if (row >= plan.depth || y < build.groundY(col, row)) {
        break;
      }
      foundation(build, col, row, y);
      build.emit({ col, row, y, block_type: "STONE_STAIRS", facing: "south" });
    }
  }
}
