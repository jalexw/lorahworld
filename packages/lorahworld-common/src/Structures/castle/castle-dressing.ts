// castle-dressing.ts
//
// The last of an abandoned castle, laid once its walls stand (it reads
// where they are): heraldic banners hung high on the great hall's walls —
// either side of the treasure chest at its head and along its sides by the
// pillars, a few fallen — and either side of the keep's door, facing the
// gate; cobwebs strung in the hall's corners and up in the corners of the
// wall walk's passages through the towers; and the ivy over the walls
// (`castle-ivy.ts`). Rolls are hashes of the tile, so nothing here depends
// on the order things were laid in.

import type { BlockFacing } from "@/Blocks/block-facing";
import type { BlockType } from "@/Blocks/BlockType";
import { rectTiles } from "@/Dungeons/castle/castle-geometry";
import { throneRoomPillars } from "@/Dungeons/castle/castle-walls";
import { castlePavingRoll, isCastleMasonry } from "./castle-masonry";
import { castleWallKind } from "./castle-walls";
import { isCastleWallWalkTile } from "./castle-zones";
import { growCastleIvy } from "./castle-ivy";
import { tileKey, type ICastleBuild } from "./CastleBuild";

/** How high a banner hangs: its cell this many above the paving's (its foot two blocks over the floor). */
export const CASTLE_BANNER_HEIGHT = 3 as const satisfies number;
/** How likely each banner down the hall's sides still hangs. */
export const CASTLE_BANNER_HANGING_CHANCE = 0.8 as const satisfies number;
/** How likely a corner is cobwebbed. */
export const CASTLE_COBWEB_CHANCE = 0.6 as const satisfies number;

const BANNER_SALT = 11 as const satisfies number;
const COBWEB_SALT = 12 as const satisfies number;

/** Facing south (layout +row) a banner's back is to the wall at row − 1. */
const BEHIND: Record<BlockFacing, readonly [dc: number, dr: number]> = {
  north: [0, 1],
  east: [-1, 0],
  south: [0, -1],
  west: [1, 0],
};

/** Hang a banner on a tile if the cell is clear and plain masonry (no slit) stands behind it. */
function hangBanner(build: ICastleBuild, col: number, row: number, facing: BlockFacing): void {
  const y: number = build.site.floor_y + CASTLE_BANNER_HEIGHT;
  const [dc, dr] = BEHIND[facing];
  const behind: BlockType | undefined = build.blockAt(col + dc, row + dr, y);
  if (build.blockAt(col, row, y) !== undefined || !isCastleMasonry(behind) || behind === "ARROW_SLIT") {
    return;
  }
  build.emit({ col, row, y, block_type: "HERALDIC_BANNER", facing });
}

function hangBanners(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { seed } = build.site;
  const room = plan.throne_room;
  // At the head of the hall, either side of the treasure chest
  hangBanner(build, plan.gate_col - 2, room.row, "south");
  hangBanner(build, plan.gate_col + 2, room.row, "south");
  // Down its sides, by the pillars
  for (const [col, row] of throneRoomPillars(plan)) {
    if (castlePavingRoll(seed, col, row, BANNER_SALT) < CASTLE_BANNER_HANGING_CHANCE) {
      const west: boolean = col < plan.gate_col;
      hangBanner(build, west ? room.col : room.col + room.width - 1, row, west ? "east" : "west");
    }
  }
  // Outside, either side of the keep's door
  const before: number = plan.keep.row + plan.keep.depth;
  hangBanner(build, plan.gate_col - 3, before, "south");
  hangBanner(build, plan.gate_col + 3, before, "south");
}

/** How many of a cell's four sides are masonry. */
function wallsBeside(build: ICastleBuild, col: number, row: number, y: number): number {
  return [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].filter(([dc, dr]) => isCastleMasonry(build.blockAt(col + dc!, row + dr!, y))).length;
}

function spinCobweb(build: ICastleBuild, col: number, row: number, y: number, salt: number): void {
  const clear: boolean = build.blockAt(col, row, y) === undefined && !build.taken.has(tileKey(col, row));
  if (clear && castlePavingRoll(build.site.seed, col, row, COBWEB_SALT + salt) < CASTLE_COBWEB_CHANCE) {
    build.emit({ col, row, y, block_type: "COBWEB" });
  }
}

function spinCobwebs(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { floor_y } = build.site;
  const room = plan.throne_room;
  // The hall's corners, on the floor
  for (const [col, row] of [
    [room.col, room.row],
    [room.col + room.width - 1, room.row],
    [room.col, room.row + room.depth - 1],
    [room.col + room.width - 1, room.row + room.depth - 1],
  ] as const) {
    spinCobweb(build, col, row, floor_y + 1, 0);
  }
  // Up in the corners of the walk's passages through the towers, under their roofs
  const top: number = floor_y + build.spec.wall_height + build.spec.wall_walk_headroom;
  for (const [col, row] of rectTiles(plan.castle)) {
    if (
      isCastleWallWalkTile(plan, col, row) &&
      castleWallKind(build, col, row) === "tower" &&
      wallsBeside(build, col, row, top) >= 2
    ) {
      spinCobweb(build, col, row, top, 1);
    }
  }
}

export function dressAbandonedCastle(build: ICastleBuild): void {
  hangBanners(build);
  spinCobwebs(build);
  growCastleIvy(build);
}
