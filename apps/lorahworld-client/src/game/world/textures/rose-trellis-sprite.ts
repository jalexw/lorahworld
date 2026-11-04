// rose-trellis-sprite.ts
//
// The rose trellis's hotbar icon (see cottage-decor-sprites.ts): a white
// lattice of laths with a climbing rose's leaves scrambling up it and five
// pink blooms with pale hearts among them, worked out from the lattice's
// lines, the leaves and the blooms' middles rather than drawn row by row.

import type { SpritePalette } from "./sprite-raster";

/** The rose trellis's lattice: uprights and cross laths, white. */
const TRELLIS_UPRIGHTS: ReadonlySet<number> = new Set([1, 5, 9, 13]);
const TRELLIS_CROSSES: ReadonlySet<number> = new Set([2, 6, 10, 14]);
/** The rose's leaves (`g`, `G`) up the lattice, and the middles of its blooms. */
const TRELLIS_LEAVES: readonly (readonly [x: number, y: number, leaf: "g" | "G"])[] = [
  [3, 14, "g"], [4, 13, "G"], [3, 12, "g"], [6, 11, "G"], [7, 10, "g"], [8, 9, "g"], [9, 8, "G"],
  [10, 7, "g"], [12, 8, "g"], [13, 9, "G"], [9, 4, "g"], [8, 3, "g"], [7, 2, "G"], [4, 7, "g"],
  [3, 6, "G"], [2, 5, "g"], [11, 12, "g"], [13, 3, "G"],
];
const TRELLIS_BLOOMS: readonly (readonly [x: number, y: number])[] = [
  [5, 12],
  [11, 6],
  [6, 4],
  [12, 11],
  [3, 8],
];

/** The trellis's icon, worked out from its lattice, its leaves and its blooms. */
export function roseTrellisSprite(): string[] {
  const cells: string[][] = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => {
      const inside: boolean = x >= 1 && x <= 14;
      return inside && (TRELLIS_UPRIGHTS.has(x) || TRELLIS_CROSSES.has(y)) ? "l" : ".";
    }),
  );
  for (const [x, y, leaf] of TRELLIS_LEAVES) {
    cells[y]![x] = leaf;
  }
  for (const [x, y] of TRELLIS_BLOOMS) {
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      cells[y + dy]![x + dx] = "P";
    }
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      cells[y + dy]![x + dx] = "p";
    }
    cells[y]![x] = "y";
  }
  return cells.map((row) => row.join(""));
}

export const ROSE_TRELLIS_SPRITE_PALETTE: SpritePalette = {
  l: [242, 238, 228, 255], // the white laths
  g: [111, 166, 80, 255], // leaves
  G: [86, 140, 64, 255],
  p: [244, 143, 177, 255], // a bloom's petals
  P: [227, 93, 122, 255], // ...deeper at its edge
  y: [252, 231, 162, 255], // its pale heart
};
