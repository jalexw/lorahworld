// castle-arrow-slits.ts
//
// The arrow slits up an abandoned castle's towers and keep, pierced once
// the walls stand: on every open face of a tower, and on the keep's outer
// faces, a slit in the middle of the face (and more along a long one,
// `CASTLE_ARROW_SLIT_SPACING` apart) at two heights — low in the tower's
// body, and up where the wall walk runs through it, so the slits look out
// of the walk's passage. A face is a run of the wall's masonry, at one
// course, with open air before it; its end tiles (the corners) are never
// pierced. Pure, like the rest of the build: it reads what the walls laid.

import type { BlockType } from "@/Blocks/BlockType";
import { isInRect } from "@/Dungeons/castle/castle-geometry";
import { castleWallKind } from "./castle-walls";
import type { ICastleBuild } from "./CastleBuild";

/** The courses (counted up from the floor) the slits are pierced at. */
export const CASTLE_ARROW_SLIT_COURSES = [3, 7] as const satisfies readonly number[];
/** How far apart the slits along one long face stand. */
export const CASTLE_ARROW_SLIT_SPACING = 4 as const satisfies number;

/** The masonry a slit may be pierced through (not a carved band). */
const PIERCEABLE: ReadonlySet<BlockType> = new Set<BlockType>([
  "STONE_BRICKS",
  "COBBLESTONE",
  "MOSSY_STONE_BRICKS",
  "CRACKED_STONE_BRICKS",
]);

/** The four sides of a tile: the step towards it, and whether a face that way runs along a row. */
const SIDES = [
  { dc: 0, dr: -1, along_row: true },
  { dc: 0, dr: 1, along_row: true },
  { dc: 1, dr: 0, along_row: false },
  { dc: -1, dr: 0, along_row: false },
] as const;

/**
 * Where along a face from `start` to `end` (inclusive) its slits go: the
 * middle, and every `spacing` either side of it, never at either end.
 */
export function arrowSlitPositions(start: number, end: number, spacing: number = CASTLE_ARROW_SLIT_SPACING): number[] {
  if (end - start < 2) {
    return [];
  }
  const middle: number = start + Math.floor((end - start) / 2);
  const positions: number[] = [];
  for (let at = middle - spacing * Math.floor((middle - start - 1) / spacing); at < end; at += spacing) {
    positions.push(at);
  }
  return positions;
}

/** Whether a tile's masonry at `y` looks out on open air towards one side (outwards, for the keep). */
function facesOpenAir(build: ICastleBuild, col: number, row: number, y: number, dc: number, dr: number): boolean {
  if (!PIERCEABLE.has(build.blockAt(col, row, y)!)) {
    return false;
  }
  const kind = castleWallKind(build, col, row);
  if (kind === "curtain" || kind === undefined) {
    return false;
  }
  if (kind === "keep" && isInRect(build.layout.plan.keep, col + dc, row + dr)) {
    return false; // the hall is hung with banners instead
  }
  return build.blockAt(col + dc, row + dr, y) === undefined;
}

/** Pierce the slits of every face at one course. */
function pierceCourse(build: ICastleBuild, course: number): void {
  const { grid } = build.layout;
  const y: number = build.site.floor_y + course;
  // Each side's facing tiles, keyed by the face's line, listing where along it they are
  const faces = new Map<string, number[]>();
  for (const index of build.layout.grid.wall_columns.keys()) {
    const col: number = index % grid.width;
    const row: number = Math.floor(index / grid.width);
    SIDES.forEach(({ dc, dr, along_row }, side) => {
      if (facesOpenAir(build, col, row, y, dc, dr)) {
        const key = `${side}|${along_row ? row : col}`;
        const list = faces.get(key) ?? [];
        list.push(along_row ? col : row);
        faces.set(key, list);
      }
    });
  }
  for (const [key, list] of faces) {
    const [side, line] = key.split("|").map(Number) as [number, number];
    const { along_row } = SIDES[side]!;
    list.sort((a, b) => a - b);
    // Split into unbroken runs: each one face
    let start: number = 0;
    for (let i = 1; i <= list.length; i++) {
      if (i < list.length && list[i] === list[i - 1]! + 1) {
        continue;
      }
      for (const at of arrowSlitPositions(list[start]!, list[i - 1]!)) {
        const [col, row] = along_row ? [at, line] : [line, at];
        build.emit({ col, row, y, block_type: "ARROW_SLIT" });
      }
      start = i;
    }
  }
}

export function pierceCastleArrowSlits(build: ICastleBuild): void {
  for (const course of CASTLE_ARROW_SLIT_COURSES) {
    pierceCourse(build, course);
  }
}
