// fabric-pattern-tiles.ts
//
// The fabric prints as pixel art (see @lorahworld/common's FabricPattern):
// each pattern is a 16×16 tile that repeats seamlessly over a garment —
// two motifs a tile, half-dropped so the rows are offset like a real
// print — and a tiny version of itself for the 16×16 item icons. Every
// texel is one of a few *roles* (the cloth's ground, the motif's accent,
// its detail, a seed, a half-tone) and only then a colour, so one stencil
// prints in any colours. Pure: no DOM, no three.js.

import type { FabricPatternId } from "@lorahworld/common/Equipment";
import { clampByte, mix, type IPixelImage, type RGB } from "@/game/world/textures/pixel-textures/pixel-image";

/** Texels a side of one tile of a print. */
export const FABRIC_TILE_SIZE = 16 as const satisfies number;

/**
 * What a texel of a print is: the cloth (`.`), the motif (`#`), the
 * motif's detail (`o`: a flower's heart, a strawberry's leaves, a twinkle),
 * a strawberry's seed (`s`), or a half-tone between cloth and motif (`m`:
 * gingham where one band crosses the cloth).
 */
export type FabricTexelRole = "." | "#" | "o" | "s" | "m";

export interface IFabricColors {
  /** The cloth: the garment's colour or dye. */
  readonly ground: RGB;
  readonly accent: RGB;
  readonly detail: RGB;
}

/** A motif stamped twice a tile: at `at` and half a tile across and down from it. */
interface IMotifPrint {
  readonly kind: "motif";
  readonly stencil: readonly string[];
  readonly at: readonly [x: number, y: number];
  /** Single texels of `o` scattered between the motifs (a star print's twinkles). */
  readonly sparkles?: readonly (readonly [x: number, y: number])[];
}

/** A print computed per texel (checks, stripes). */
interface IFieldPrint {
  readonly kind: "field";
  readonly role: (x: number, y: number) => FabricTexelRole;
}

type FabricPrint = IMotifPrint | IFieldPrint;

const DOT: readonly string[] = [
  ".###.",
  "#####",
  "#####",
  "#####",
  ".###.",
];

const HEART: readonly string[] = [
  "##.##",
  "#####",
  "#####",
  ".###.",
  "..#..",
];

const STAR: readonly string[] = [
  "..#..",
  "..#..",
  "#####",
  ".###.",
  ".#.#.",
];

const FLOWER: readonly string[] = [
  ".#.#.",
  "##.##",
  "..o..",
  "##.##",
  ".#.#.",
];

const STRAWBERRY: readonly string[] = [
  ".o.o.",
  "#ooo#",
  "#s#s#",
  "##s##",
  ".#s#.",
  "..#..",
];

const FABRIC_PRINTS: Record<FabricPatternId, FabricPrint> = {
  polka_dots: { kind: "motif", stencil: DOT, at: [2, 2] },
  gingham: {
    kind: "field",
    role: (x, y) => {
      const across: boolean = x % 8 < 4;
      const down: boolean = y % 8 < 4;
      return across && down ? "." : across || down ? "m" : "#";
    },
  },
  candy_stripes: { kind: "field", role: (x) => (x % 8 < 4 ? "." : "#") },
  hearts: { kind: "motif", stencil: HEART, at: [2, 2] },
  stars: { kind: "motif", stencil: STAR, at: [2, 1], sparkles: [[12, 3], [5, 12], [14, 14], [8, 6]] },
  florals: { kind: "motif", stencil: FLOWER, at: [2, 2] },
  strawberries: { kind: "motif", stencil: STRAWBERRY, at: [2, 1] },
};

function wrap(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/** The roles of every texel of a print over a square of `size` (a tile). */
function printRoles(pattern_id: FabricPatternId, size: number): FabricTexelRole[] {
  const print: FabricPrint = FABRIC_PRINTS[pattern_id];
  const roles: FabricTexelRole[] = new Array<FabricTexelRole>(size * size).fill(".");
  if (print.kind === "field") {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        roles[y * size + x] = print.role(x, y);
      }
    }
    return roles;
  }
  const half: number = size / 2;
  for (const [offsetX, offsetY] of [[0, 0], [half, half]] as const) {
    print.stencil.forEach((row: string, dy: number) => {
      for (let dx = 0; dx < row.length; dx++) {
        const role = row[dx] as FabricTexelRole;
        if (role !== ".") {
          const x: number = wrap(print.at[0] + offsetX + dx, size);
          const y: number = wrap(print.at[1] + offsetY + dy, size);
          roles[y * size + x] = role;
        }
      }
    });
  }
  for (const [x, y] of print.sparkles ?? []) {
    roles[wrap(y, size) * size + wrap(x, size)] = "o";
  }
  return roles;
}

/** The colour a texel of each role is printed in. */
export function fabricRoleColor(role: FabricTexelRole, colors: IFabricColors): RGB {
  switch (role) {
    case ".":
      return colors.ground;
    case "#":
      return colors.accent;
    case "o":
      return colors.detail;
    case "s":
      return mix(colors.accent, [255, 236, 170], 0.7);
    case "m":
      return mix(colors.ground, colors.accent, 0.5);
  }
}

/** The role of the texel at a tile position (wrapped), for the icons and tests. */
export function fabricTexelRole(pattern_id: FabricPatternId, x: number, y: number): FabricTexelRole {
  const roles: FabricTexelRole[] = printRoles(pattern_id, FABRIC_TILE_SIZE);
  return roles[wrap(y, FABRIC_TILE_SIZE) * FABRIC_TILE_SIZE + wrap(x, FABRIC_TILE_SIZE)]!;
}

/**
 * One tile of a print in its colours, opaque, top row first. It repeats
 * seamlessly: every motif that runs off an edge comes back in at the other.
 */
export function renderFabricPatternTile(
  pattern_id: FabricPatternId,
  colors: IFabricColors,
): IPixelImage {
  const size: number = FABRIC_TILE_SIZE;
  const roles: FabricTexelRole[] = printRoles(pattern_id, size);
  const data = new Uint8ClampedArray(size * size * 4);
  roles.forEach((role: FabricTexelRole, index: number) => {
    const color: RGB = fabricRoleColor(role, colors);
    data[index * 4] = clampByte(color[0]);
    data[index * 4 + 1] = clampByte(color[1]);
    data[index * 4 + 2] = clampByte(color[2]);
    data[index * 4 + 3] = 255;
  });
  return { width: size, height: size, data };
}

/** The prints at icon scale, as 4×4 stencils that repeat (half-dropped rows). */
const ICON_STENCILS: Record<Exclude<FabricPatternId, "gingham" | "candy_stripes">, readonly string[]> = {
  polka_dots: ["#...", "....", "..#.", "...."],
  hearts: ["#...", "....", "..#.", "...."],
  stars: ["#...", "....", "..o.", "...."],
  florals: ["#...", "....", "..o.", "...."],
  strawberries: ["o...", "#...", "..o.", "..#."],
};

/**
 * The print at icon scale: one texel of a 16×16 icon. Motifs shrink to a
 * texel or two — dots in offset rows, checks and stripes two texels wide —
 * so a printed garment's icon reads as its print.
 */
export function fabricIconRole(pattern_id: FabricPatternId, x: number, y: number): FabricTexelRole {
  if (pattern_id === "gingham") {
    const across: boolean = x % 4 < 2;
    const down: boolean = y % 4 < 2;
    return across && down ? "." : across || down ? "m" : "#";
  }
  if (pattern_id === "candy_stripes") {
    return x % 4 < 2 ? "." : "#";
  }
  const stencil: readonly string[] = ICON_STENCILS[pattern_id];
  return stencil[wrap(y, 4)]![wrap(x, 4)] as FabricTexelRole;
}
