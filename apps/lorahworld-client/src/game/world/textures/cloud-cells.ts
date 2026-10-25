// cloud-cells.ts
//
// The cloud field: a square grid of sky cells that tiles seamlessly, one
// texel per cell, which the clouds overhead and their shadows on the ground
// are both read from (see game/world/atmosphere/weather/clouds/). A cell's
// red channel is its *rank* — how readily it clouds over: a sky covering a
// share `c` of itself clouds every cell ranked below `c` — and its green
// channel is a shade of its own, so a cloud deck is mottled cell by cell.
//
// The ranks come from tileable value noise (broad blobs with ragged edges)
// and are then equalized: sorted, and spread evenly over 0-255, so exactly a
// share `c` of the cells is clouded at cover `c` and cells low in rank sit in
// the hearts of the clouds. Pure and deterministic, like every recipe here.

import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { tileableValueNoise, type IPixelImage } from "./pixel-textures";

/** Cells along each side of the field (it repeats after this many). */
export const CLOUD_FIELD_SIZE = 128 as const satisfies number;

const CLOUD_FIELD_SEED = 0x636c6f75 as const satisfies number;
const CLOUD_SHADE_SEED = 0x73686164 as const satisfies number;

/**
 * The noise octaves the ranks are drawn from, as lattice spacings in cells:
 * broad cloud masses, then ever finer raggedness at their edges. Each
 * spacing divides the field, so every octave wraps at its edge.
 */
const CLOUD_FIELD_OCTAVES: readonly { cell: number; weight: number }[] = [
  { cell: 16, weight: 0.56 },
  { cell: 8, weight: 0.26 },
  { cell: 4, weight: 0.12 },
  { cell: 2, weight: 0.06 },
];

/** The raw (unequalized) noise of one cell, in [0, 1]. */
function cloudNoise(x: number, y: number): number {
  let value: number = 0;
  CLOUD_FIELD_OCTAVES.forEach(({ cell, weight }, octave) => {
    value +=
      weight *
      tileableValueNoise(
        (CLOUD_FIELD_SEED + octave * 0x9e3779b9) >>> 0,
        x + 0.5,
        y + 0.5,
        cell,
        CLOUD_FIELD_SIZE / cell,
      );
  });
  return value;
}

/**
 * Render the cloud field: texel (x, y) — row y, column x, rows in order from
 * the start of the buffer — is cell (x, y) of the sky, x along world +x and y
 * along world +z. Red: the cell's rank (0-255, evenly spread); green: its
 * shade; blue unused; alpha opaque.
 */
export function renderCloudField(): IPixelImage {
  const size: number = CLOUD_FIELD_SIZE;
  const count: number = size * size;
  const noise = new Float64Array(count);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      noise[y * size + x] = cloudNoise(x, y);
    }
  }
  // Equalize: the i-th lowest cell gets rank i / count of the byte range
  const order: number[] = Array.from({ length: count }, (_, i) => i);
  order.sort((a, b) => noise[a]! - noise[b]! || a - b);
  const data = new Uint8ClampedArray(count * 4);
  order.forEach((cell, rank) => {
    const offset: number = cell * 4;
    const x: number = cell % size;
    const y: number = Math.floor(cell / size);
    data[offset] = Math.floor((rank * 256) / count);
    data[offset + 1] = Math.floor(hashLatticePoint(CLOUD_SHADE_SEED, x, y) * 256);
    data[offset + 2] = 0;
    data[offset + 3] = 255;
  });
  return { width: size, height: size, data };
}

/** The cell (x, y)'s rank byte (0-255) in a rendered field, wrapping beyond its edge. */
export function getCloudCellRank(field: IPixelImage, x: number, y: number): number {
  const size: number = field.width;
  const cx: number = ((Math.floor(x) % size) + size) % size;
  const cy: number = ((Math.floor(y) % size) + size) % size;
  return field.data[(cy * size + cx) * 4]!;
}

/** Whether cell (x, y) is clouded when a share `cover` (in [0, 1]) of the sky is. */
export function isCloudCell(field: IPixelImage, x: number, y: number, cover: number): boolean {
  return getCloudCellRank(field, x, y) < cover * 256;
}
