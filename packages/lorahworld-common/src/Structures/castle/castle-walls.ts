// castle-walls.ts
//
// An abandoned castle's walls, towers, keep and the pillars of its hall,
// raised on the plinth to the heights the rolled layout gives them. The
// curtain wall stands whole, so its walk runs all the way round: where a
// tower stands across it the walk tunnels through (`wall_walk_headroom`
// courses high, the tower standing on over it), and over the gate a lintel
// carries it across. Along its outer edge runs an unbroken parapet two
// blocks high — a course of masonry crowned with battlements — that nobody
// can jump over or slip through. The years show elsewhere: the towers'
// tops broken (never down into a passage's roof) and their battlements
// gapped, the keep crumbling, and some of its fallen stone in the hall.

import type { IDungeonWallColumn } from "@/Dungeons/dungeon-layout-features";
import { rectTiles } from "@/Dungeons/castle/castle-geometry";
import { castleGateRect } from "@/Dungeons/castle/castle-walls";
import {
  CASTLE_RUIN_MAX_DECAY,
  castleMasonryAt,
  castlePavingRoll,
  castleRuinDecay,
} from "./castle-masonry";
import { castleEdgeDistance, castleZoneAt, isCastleWallWalkTile } from "./castle-zones";
import { tileKey, wallCourses, type ICastleBuild } from "./CastleBuild";

/** How often a badly crumbled keep wall has left rubble on the floor beside it. */
const RUBBLE_CHANCE = 0.45 as const satisfies number;

type TWallKind = "curtain" | "tower" | "keep";

function wallKind(build: ICastleBuild, col: number, row: number, column: IDungeonWallColumn): TWallKind {
  if (castleZoneAt(build.layout.plan, col, row) === "keep") {
    return "keep";
  }
  return wallCourses(column) > build.spec.wall_height ? "tower" : "curtain";
}

/** How many courses the years have taken off a wall tile of a kind. */
function decayOf(build: ICastleBuild, kind: TWallKind, col: number, row: number): number {
  const decay: number = castleRuinDecay(build.site.seed, col, row);
  switch (kind) {
    case "curtain":
      return 0; // the walk stays whole
    case "tower": {
      // Never down into the roof over the walk's passage
      const { spec } = build;
      const spare: number = spec.shape.tower_height - (spec.wall_height + spec.wall_walk_headroom + 1);
      return Math.min(decay, Math.max(0, spare));
    }
    case "keep":
      return Math.min(decay, CASTLE_RUIN_MAX_DECAY);
  }
}

/**
 * The wall walk's parapet on a tile of the curtain wall's outer edge: a
 * course of masonry over the walk, crowned with a battlement — two blocks,
 * too high to jump.
 */
function buildParapet(build: ICastleBuild, col: number, row: number): void {
  const { floor_y, seed } = build.site;
  const course: number = build.spec.wall_height + 1;
  build.emit({ col, row, y: floor_y + course, block_type: castleMasonryAt(seed, col, row, course) });
  build.emit({ col, row, y: floor_y + course + 1, block_type: "STONE_BATTLEMENT" });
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
  const zone = castleZoneAt(build.layout.plan, dc, dr);
  return zone !== "outside" && !build.isWall(dc, dr) && !build.taken.has(tileKey(dc, dr))
    ? [dc, dr]
    : null;
}

function dropRubble(build: ICastleBuild, col: number, row: number): void {
  const { floor_y } = build.site;
  const rubble = rubbleTile(build, col, row);
  if (!rubble) {
    return;
  }
  const paving = build.blockAt(rubble[0], rubble[1], floor_y);
  const on_paving: boolean = paving === "STONE_BRICKS" || paving === "COBBLESTONE";
  if (on_paving && !build.blockAt(rubble[0], rubble[1], floor_y + 1)) {
    build.emit({ col: rubble[0], row: rubble[1], y: floor_y + 1, block_type: "STONES" });
  }
}

/** Every wall tile, to its height less its decay, tunnelled where the walk runs through a tower. */
function buildWallTiles(build: ICastleBuild): void {
  const { grid, plan } = build.layout;
  const { floor_y, seed } = build.site;
  const { wall_height, wall_walk_headroom } = build.spec;
  for (const [index, column] of grid.wall_columns) {
    const col: number = index % grid.width;
    const row: number = Math.floor(index / grid.width);
    const kind: TWallKind = wallKind(build, col, row, column);
    const decay: number = decayOf(build, kind, col, row);
    const courses: number = Math.max(1, wallCourses(column) - decay);
    const tunnelled: boolean = kind === "tower" && isCastleWallWalkTile(plan, col, row);
    // Course 0 is the plinth course the wall stands in, level with the paving
    for (let course = 0; course <= courses; course++) {
      const in_passage: boolean =
        tunnelled && course > wall_height && course <= wall_height + wall_walk_headroom;
      if (!in_passage) {
        build.emit({ col, row, y: floor_y + course, block_type: castleMasonryAt(seed, col, row, course) });
      }
    }
    if (kind === "curtain" && castleEdgeDistance(plan, col, row) === 0) {
      buildParapet(build, col, row);
    } else if (column.parapet === true && decay === 0) {
      build.emit({ col, row, y: floor_y + courses + 1, block_type: "STONE_BATTLEMENT" });
    }
    if (kind === "keep" && decay >= 2) {
      dropRubble(build, col, row);
    }
  }
}

/**
 * The lintel over the gate: from the top of the opening up to the walk, so
 * the walk crosses the gate, with the parapet along its outer edge.
 */
function buildGateLintel(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { floor_y, seed } = build.site;
  const { wall_height, gate_height } = build.spec;
  for (const [col, row] of rectTiles(castleGateRect(plan))) {
    for (let course = gate_height + 1; course <= wall_height; course++) {
      build.emit({ col, row, y: floor_y + course, block_type: castleMasonryAt(seed, col, row, course) });
    }
    if (castleEdgeDistance(plan, col, row) === 0) {
      buildParapet(build, col, row);
    }
  }
}

export function buildCastleWallBlocks(build: ICastleBuild): void {
  buildWallTiles(build);
  buildGateLintel(build);
}
