// patchwork-quilt-faces.ts
//
// The patchwork quilt's faces: on top, a four-by-four patchwork of rose,
// sage, butter and sky squares, a cream heart-square of four patches in the
// middle with a rose heart quilted into it, and a running stitch round the
// edge; its edges show rose cotton and its underside the cream backing.

import type { ISurfaceTextureRecipe } from "../pixel-textures";
import type { SpritePalette } from "../sprite-raster";
import type { IPaintedBlockFace, PaintedBlockFace } from "../painted-block-face";

const COTTON = (seed: number, base: [number, number, number]): ISurfaceTextureRecipe => ({
  seed,
  base,
  contrast: 0.04,
  strata: { color: [base[0] - 16, base[1] - 16, base[2] - 16], period: 2 },
});

export const PATCHWORK_QUILT_PALETTE: SpritePalette = {
  r: [238, 160, 178, 255], // rose
  s: [162, 196, 146, 255], // sage
  y: [248, 220, 132, 255], // butter
  b: [150, 196, 232, 255], // sky
  c: [250, 242, 222, 255], // cream
  h: [222, 92, 122, 255], // the heart
  H: [244, 150, 172, 255], // its highlight
  t: [255, 252, 244, 255], // the running stitch
};

/** The patches, a letter each, four by four (the middle four are the heart's). */
const PATCHES: readonly string[] = ["rsyb", "yccr", "bccs", "sbry"];
/** The heart quilted into the cream middle (rows 4–11, columns 4–11). */
const HEART: readonly string[] = [
  "cccccccc",
  "chhcchhc",
  "hHhhhhhh",
  "hhhhhhhh",
  "chhhhhhc",
  "cchhhhcc",
  "ccchhccc",
  "cccccccc",
];

/** The quilt's top, worked out from its patches, its heart and its stitched edge. */
export function patchworkQuiltTop(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) {
      const edge: boolean = x === 0 || y === 0 || x === 15 || y === 15;
      if (edge && (x + y) % 2 === 0) {
        row += "t";
      } else if (x >= 4 && x < 12 && y >= 4 && y < 12) {
        row += HEART[y - 4]![x - 4]!;
      } else {
        row += PATCHES[Math.floor(y / 4)]![Math.floor(x / 4)]!;
      }
    }
    rows.push(row);
  }
  return rows;
}

export const PATCHWORK_QUILT_FACES: Readonly<Record<PaintedBlockFace, IPaintedBlockFace>> = {
  side: { recipe: COTTON(0x9a71, [238, 160, 178]) },
  top: { recipe: COTTON(0x9a72, [250, 242, 222]), overlay: patchworkQuiltTop(), palette: PATCHWORK_QUILT_PALETTE },
  bottom: { recipe: COTTON(0x9a73, [246, 236, 214]) },
};
