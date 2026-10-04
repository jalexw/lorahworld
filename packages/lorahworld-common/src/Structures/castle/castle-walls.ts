// castle-walls.ts
//
// An abandoned castle's walls, towers, keep and the pillars of its hall,
// raised on the plinth to the heights the rolled layout gives them — less
// whatever the years have taken off the top (`castleRuinDecay`). Where a
// wall still stands to its full height its parapet keeps its battlement;
// where it has crumbled the battlement is gone, and some of the fallen
// stone lies in the courtyard below.

import type { IDungeonWallColumn } from "@/Dungeons/dungeon-layout-features";
import { castleMasonryAt, castlePavingRoll, castleRuinDecay } from "./castle-masonry";
import { tileKey, type ICastleBuild } from "./CastleBuild";

/** How often a badly crumbled wall has left rubble on the floor beside it. */
const RUBBLE_CHANCE = 0.45 as const satisfies number;

/** Courses a wall tile stands above the floor before any crumbling (its merlon not counted). */
function wallCourses(column: IDungeonWallColumn): number {
  return column.merlon ? column.height - 1 : column.height;
}

/** A floor tile beside a wall tile, for its rubble. */
function rubbleTile(build: ICastleBuild, col: number, row: number): [number, number] | null {
  const roll: number = castlePavingRoll(build.site.seed, col, row, 2);
  if (roll >= RUBBLE_CHANCE) {
    return null;
  }
  const sides: [number, number][] = [
    [col + 1, row],
    [col - 1, row],
    [col, row + 1],
    [col, row - 1],
  ];
  const [dc, dr] = sides[Math.floor((roll / RUBBLE_CHANCE) * sides.length)]!;
  const { plan } = build.layout;
  const inside: boolean =
    dc >= plan.castle.col &&
    dr >= plan.castle.row &&
    dc < plan.castle.col + plan.castle.width &&
    dr < plan.castle.row + plan.castle.depth;
  return inside && !build.isWall(dc, dr) && !build.taken.has(tileKey(dc, dr)) ? [dc, dr] : null;
}

export function buildCastleWallBlocks(build: ICastleBuild): void {
  const { grid } = build.layout;
  const { floor_y, seed } = build.site;
  for (const [index, column] of grid.wall_columns) {
    const col: number = index % grid.width;
    const row: number = Math.floor(index / grid.width);
    const decay: number = castleRuinDecay(seed, col, row);
    const courses: number = Math.max(1, wallCourses(column) - decay);
    // Course 0 is the plinth course the wall stands in, level with the paving
    for (let course = 0; course <= courses; course++) {
      build.emit({ col, row, y: floor_y + course, block_type: castleMasonryAt(seed, col, row, course) });
    }
    if (column.parapet && decay === 0) {
      build.emit({ col, row, y: floor_y + courses + 1, block_type: "STONE_BATTLEMENT" });
    }
    if (decay >= 2) {
      const rubble = rubbleTile(build, col, row);
      const paving = rubble ? build.blockAt(rubble[0], rubble[1], floor_y) : undefined;
      const lies_on_paving: boolean = paving === "COBBLESTONE" || paving === "STONE_BRICKS";
      if (rubble && lies_on_paving && !build.blockAt(rubble[0], rubble[1], floor_y + 1)) {
        build.emit({ col: rubble[0], row: rubble[1], y: floor_y + 1, block_type: "STONES" });
      }
    }
  }
}
