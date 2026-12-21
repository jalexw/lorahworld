// woodpile-faces.ts
//
// The woodpile's faces. Its `end` faces — the one it is turned to and the
// one behind — show the stack: round cut ends in two staggered rows, no two
// quite the same size, each pale wood inside its bark with a ring or a split
// at its heart, dark gaps between them. The logs run front to back, so the sides show bark in
// lengthwise rows and the top the same logs from above; underneath, the
// bottom row in shade. The rows and the logs both wrap at the edge, so a
// wall of piles is one long stack.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace } from "../painted-block-face";
import type { PaintedBlockFaces } from "../painted-block-faces";

const SIZE = 16;

/** The dark between the logs, behind their ends. */
const GAPS: ISurfaceTextureRecipe = {
  seed: 0x10a6,
  base: [66, 44, 32],
  contrast: 0.1,
};

/** Bark in rows a log deep, seen from the side: the logs lie along the face. */
const BARK_SIDE: ISurfaceTextureRecipe = {
  seed: 0x10a7,
  base: [136, 96, 62],
  contrast: 0.12,
  flecks: [
    { chance: 0.07, color: [166, 122, 82] }, // bark catching the light
    { chance: 0.07, color: [102, 70, 46] }, // furrows
  ],
};

const BARK_TOP: ISurfaceTextureRecipe = { ...BARK_SIDE, seed: 0x10a8 };

const BARK_BOTTOM: ISurfaceTextureRecipe = {
  ...BARK_SIDE,
  seed: 0x10a9,
  base: [106, 74, 48],
  bark: { color: [66, 44, 32], period: 8 },
};

const WOODPILE_PALETTE: SpritePalette = {
  B: [140, 98, 62, 255], // bark, lit
  b: [100, 68, 44, 255], // bark in shade
  W: [236, 200, 144, 255], // fresh-cut wood
  w: [216, 174, 116, 255], // wood
  o: [198, 146, 96, 255], // a darker, older end
  r: [164, 116, 72, 255], // a ring or a split
  g: [66, 44, 32, 255], // the gap between two logs
};

/** One log of the stack, seen end on. */
interface ILogEnd {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** The key its wood is drawn in. */
  readonly wood: "W" | "w" | "o";
  /** Marked by a growth ring, or by a split run across it as it dried. */
  readonly mark: "ring" | "split";
}

/** Two rows of logs, the lower shifted half a log; the one at the edge runs on into the next pile. */
const LOG_ENDS: readonly ILogEnd[] = [
  { x: 4, y: 4, radius: 4.1, wood: "W", mark: "ring" },
  { x: 12, y: 4, radius: 3.4, wood: "o", mark: "split" },
  { x: 8, y: 12, radius: 4.1, wood: "w", mark: "split" },
  { x: 0, y: 12, radius: 4.1, wood: "W", mark: "ring" },
];

/** The shorter way from `centre` to `value` round the texture. */
function wrappedOffset(value: number, centre: number): number {
  return ((value - centre + SIZE * 1.5) % SIZE) - SIZE / 2;
}

/** The key a log draws at an offset from its heart, or null outside it. */
function logEndKey(log: ILogEnd, dx: number, dy: number): string | null {
  const distance: number = Math.hypot(dx, dy);
  if (distance > log.radius) {
    return null;
  }
  if (distance > log.radius - 1) {
    return dy < 0 ? "B" : "b"; // the bark, lit from above
  }
  const marked: boolean =
    log.mark === "ring" ? distance < 0.8 : Math.abs(dx + dy) < 0.6 && dx > -1;
  return marked ? "r" : log.wood;
}

/** The stack's cut ends; the gaps between them are left to the dark ground. */
export const WOODPILE_END_OVERLAY: readonly string[] = Array.from({ length: SIZE }, (_, y: number): string =>
  Array.from({ length: SIZE }, (_, x: number): string => {
    for (const log of LOG_ENDS) {
      const key = logEndKey(log, wrappedOffset(x + 0.5, log.x), wrappedOffset(y + 0.5, log.y));
      if (key) {
        return key;
      }
    }
    return ".";
  }).join(""),
);

/** Two logs lying along the face, a dark line under each. */
const LOG_ROWS: readonly string[] = Array.from({ length: SIZE }, (_, y: number): string => {
  const key: string = ({ 0: "B", 7: "g", 8: "B", 15: "g" } as Record<number, string>)[y] ?? ".";
  return key.repeat(SIZE);
});

/** The same logs from above, running away from the front. */
const LOG_COLUMNS: readonly string[] = Array.from({ length: SIZE }, (): string => "B......gB......g");

const SIDE: IPaintedBlockFace = { recipe: BARK_SIDE, overlay: LOG_ROWS, palette: WOODPILE_PALETTE };

export const WOODPILE_FACES: PaintedBlockFaces = {
  side: SIDE,
  end: { recipe: GAPS, overlay: WOODPILE_END_OVERLAY, palette: WOODPILE_PALETTE },
  top: { recipe: BARK_TOP, overlay: LOG_COLUMNS, palette: WOODPILE_PALETTE },
  bottom: { recipe: BARK_BOTTOM },
};
