// castle-floor.ts
//
// An abandoned castle's plinth and floor: under the whole walled area the
// ground is made up with cobblestone to one level (the highest ground the
// site found). The courtyard on top of it has grassed over — tall grass and
// the odd flower growing wild — but for a cobbled path from the gate to the
// keep's door; the gate passage is cobbled and the keep paved in dressed
// stone. Before the gate a flight of stone stairs runs down to the ground.

import type { BlockType } from "@/Blocks/BlockType";
import { rectTiles } from "@/Dungeons/castle/castle-geometry";
import { CASTLE_GATE_WIDTH } from "@/Dungeons/castle/castle-plan";
import {
  CASTLE_COURTYARD_FLOWER_CHANCE,
  CASTLE_COURTYARD_GRASS_CHANCE,
  castlePavingRoll,
} from "./castle-masonry";
import { castleZoneAt } from "./castle-zones";
import { tileKey, type ICastleBuild } from "./CastleBuild";

/** The wildflowers of a castle courtyard, one picked per flowering tile. */
const COURTYARD_FLOWERS = [
  "FLOWER",
  "DAISY",
  "DANDELION",
  "POPPY",
] as const satisfies readonly BlockType[];

/** Cobblestone from the ground up to (not including) `top`. */
function foundation(build: ICastleBuild, col: number, row: number, top: number): void {
  for (let y = build.groundY(col, row); y < top; y++) {
    build.emit({ col, row, y, block_type: "COBBLESTONE" });
  }
}

/** Whether a courtyard tile is on the path from the gate to the keep's door. */
function isOnPath(build: ICastleBuild, col: number, row: number): boolean {
  const { plan } = build.layout;
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  return Math.abs(col - plan.gate_col) <= half && row >= plan.keep.row + plan.keep.depth;
}

/** A courtyard tile: the path's cobbles and gravel, or grass and what grows on it. */
function courtyardTile(build: ICastleBuild, col: number, row: number): void {
  const { floor_y, seed } = build.site;
  if (isOnPath(build, col, row)) {
    const gravel: boolean = castlePavingRoll(seed, col, row, 3) < 0.18;
    build.emit({ col, row, y: floor_y, block_type: gravel ? "GRAVEL" : "COBBLESTONE" });
    return;
  }
  build.emit({ col, row, y: floor_y, block_type: "GRASS_BLOCK" });
  if (build.taken.has(tileKey(col, row))) {
    return;
  }
  const roll: number = castlePavingRoll(seed, col, row);
  if (roll < CASTLE_COURTYARD_GRASS_CHANCE) {
    build.emit({ col, row, y: floor_y + 1, block_type: "TALL_GRASS" });
  } else if (roll < CASTLE_COURTYARD_GRASS_CHANCE + CASTLE_COURTYARD_FLOWER_CHANCE) {
    const pick: number = castlePavingRoll(seed, col, row, 4);
    const flower = COURTYARD_FLOWERS[Math.floor(pick * COURTYARD_FLOWERS.length)]!;
    build.emit({ col, row, y: floor_y + 1, block_type: flower });
  }
}

/** The plinth under the walled area, and its floor. */
export function buildCastleFloor(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { floor_y } = build.site;
  for (const [col, row] of rectTiles(plan.castle)) {
    foundation(build, col, row, floor_y);
    if (build.isWall(col, row)) {
      continue; // the wall's own plinth course is the wall builder's
    }
    switch (castleZoneAt(plan, col, row)) {
      case "keep":
        build.emit({ col, row, y: floor_y, block_type: "STONE_BRICKS" });
        break;
      case "curtain":
        // The gate passage through the curtain wall
        build.emit({ col, row, y: floor_y, block_type: "COBBLESTONE" });
        break;
      default:
        courtyardTile(build, col, row);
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
