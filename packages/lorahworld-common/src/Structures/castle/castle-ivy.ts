// castle-ivy.ts
//
// The ivy grown over an abandoned castle: in patches (value noise over the
// layout, so a whole stretch of wall is green and the next bare) it climbs
// the walls from their foot — outside from the ground up over the plinth,
// inside from the courtyard's turf — up to `CASTLE_IVY_MAX_HEIGHT` blocks,
// lying flat against the masonry it clings to, until it meets the wall's
// top, an arrow slit (left clear to shoot through) or something in the
// way. Never in the great hall (it is hung with banners) or in front of
// what stands against a wall. Laid once the walls stand, since it reads
// where they are.

import type { BlockFacing } from "@/Blocks/block-facing";
import type { BlockType } from "@/Blocks/BlockType";
import { hashLatticePoint, valueNoise2d } from "@/Terrain/ChunkTerrainGenerator/noise";
import { castleZoneAt } from "./castle-zones";
import { isCastleMasonry } from "./castle-masonry";
import type { ICastleBuild } from "./CastleBuild";

const IVY_SALT = 0x1d7c_a9e1 as const satisfies number;

/** How many tiles across a patch of ivy runs. */
export const CASTLE_IVY_PATCH_TILES = 5 as const satisfies number;
/** Where the patch noise rises above this, ivy grows. */
export const CASTLE_IVY_THRESHOLD = 0.58 as const satisfies number;
/** The highest ivy climbs, in blocks. */
export const CASTLE_IVY_MAX_HEIGHT = 7 as const satisfies number;

/** The four sides of a tile, and the way ivy on it faces with a wall on that side (away from the wall). */
const SIDES = [
  { dc: 0, dr: -1, facing: "south" },
  { dc: 1, dr: 0, facing: "west" },
  { dc: 0, dr: 1, facing: "north" },
  { dc: -1, dr: 0, facing: "east" },
] as const satisfies readonly { dc: number; dr: number; facing: BlockFacing }[];

/** How high the ivy on a tile climbs (0: none grows there). */
export function castleIvyHeight(seed: number, col: number, row: number): number {
  const patch: number = valueNoise2d((seed + IVY_SALT) >>> 0, col, row, CASTLE_IVY_PATCH_TILES);
  if (patch < CASTLE_IVY_THRESHOLD) {
    return 0;
  }
  const grain: number = hashLatticePoint((seed + IVY_SALT + 1) >>> 0, col, row);
  const strength: number = (patch - CASTLE_IVY_THRESHOLD) / (1 - CASTLE_IVY_THRESHOLD);
  return 1 + Math.floor(strength * (CASTLE_IVY_MAX_HEIGHT - 1) * (0.5 + 0.5 * grain) + grain);
}

/** Whether ivy clings to a block: any of the masonry but a slit's loophole. */
function clingsTo(block_type: BlockType | undefined): boolean {
  return isCastleMasonry(block_type) && block_type !== "ARROW_SLIT";
}

/** Grow a tile's ivy up the wall on one side of it, from `bottom`. */
function climb(build: ICastleBuild, col: number, row: number, bottom: number, height: number): void {
  // The wall it climbs: the first side (from a hashed start) with masonry at its foot
  const start: number = Math.floor(hashLatticePoint((build.site.seed + IVY_SALT + 2) >>> 0, col, row) * SIDES.length);
  for (let turn = 0; turn < SIDES.length; turn++) {
    const { dc, dr, facing } = SIDES[(start + turn) % SIDES.length]!;
    if (!build.isWall(col + dc, row + dr) || !clingsTo(build.blockAt(col + dc, row + dr, bottom))) {
      continue;
    }
    for (let y = bottom; y < bottom + height; y++) {
      if (build.blockAt(col, row, y) !== undefined || !clingsTo(build.blockAt(col + dc, row + dr, y))) {
        break;
      }
      build.emit({ col, row, y, block_type: "IVY", facing });
    }
    return;
  }
}

export function growCastleIvy(build: ICastleBuild): void {
  const { plan } = build.layout;
  const { castle } = plan;
  for (let row = castle.row - 1; row <= castle.row + castle.depth; row++) {
    for (let col = castle.col - 1; col <= castle.col + castle.width; col++) {
      if (build.isWall(col, row)) {
        continue;
      }
      const zone = castleZoneAt(plan, col, row);
      if (zone === "keep") {
        continue;
      }
      const height: number = castleIvyHeight(build.site.seed, col, row);
      if (height > 0) {
        const bottom: number = zone === "outside" ? build.groundY(col, row) : build.site.floor_y + 1;
        climb(build, col, row, bottom, height);
      }
    }
  }
}
