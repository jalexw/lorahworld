// masonry-texture-layers.ts
//
// The two layers of a surface recipe (pixel-textures.ts) that lay stone by
// hand rather than leave it to the noise:
//
//   - `bricks`: square-cut blocks in staggered courses — every other course
//     shifted half a brick — each brick a shade of its own, catching the
//     light along its top edge and shadowed along its foot, with lines of
//     mortar between them;
//   - `fieldstones`: rounded stones of varying shades packed in mortar, cut
//     out by a tileable cellular (Worley) noise — each stone the cell around
//     one jittered point, rounded by darkening towards its rim and lit from
//     the upper left.
//
// Both tile at the texture edge like the noise layers (courses and bricks
// divide the size, the cells wrap), so a wall of blocks reads as one
// stretch of masonry. Pure pixel maths: renderSurfaceTexture applies them
// over the recipe's noise and flecks, which are kept as the stone's grain.

import { hashLatticePoint } from "@lorahworld/common/Terrain";
import type { RGB } from "./pixel-textures";

export interface IBrickLayer {
  /** The mortar between the bricks. */
  readonly mortar: RGB;
  /** Pixels per course, its mortar row included; the texture size must be an even number of courses. */
  readonly course: number;
  /** Pixels per brick along a course, its mortar column included; must divide the texture size. */
  readonly length: number;
  /** Brightness swing from one brick to the next (0 = every brick alike). */
  readonly shade: number;
}

export interface IFieldstoneLayer {
  /** The mortar the stones are packed in. */
  readonly mortar: RGB;
  /** Stones across (and down) the texture: the cells of the cellular noise. */
  readonly cells: number;
  /** The shades a stone is picked from, one per stone. */
  readonly tones: readonly RGB[];
  /** How wide the mortar runs between two stones, in pixels. */
  readonly mortar_width: number;
  /**
   * How rounded the stones stand, from 0 (worn flat) to 1 (a full round, the
   * default): how far a stone's rim falls into shadow and its lit side shines.
   */
  readonly relief?: number;
}

/** Where a pixel falls in a course of bricks. */
export interface IBrickTexel {
  /** On a mortar line (the last row of a course or the last column of a brick). */
  readonly mortar: boolean;
  /** Which brick: its column along the course and the course's row. */
  readonly column: number;
  readonly row: number;
  /** The pixel's offset inside the brick, from its top left. */
  readonly ix: number;
  readonly iy: number;
}

function positiveModulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function scale(color: RGB, factor: number): RGB {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

function luma(color: RGB): number {
  return color[0] * 0.299 + color[1] * 0.587 + color[2] * 0.114;
}

/** Locates pixel (x, y) of a `size`-pixel texture in its staggered course. */
export function brickTexelAt(x: number, y: number, size: number, layer: IBrickLayer): IBrickTexel {
  const { course, length } = layer;
  const row: number = Math.floor(positiveModulo(y, size) / course);
  // Every other course is laid half a brick along
  const shifted: number = positiveModulo(x + (row % 2) * (length / 2), size);
  const column: number = Math.floor(shifted / length);
  const ix: number = shifted % length;
  const iy: number = positiveModulo(y, size) % course;
  return { mortar: iy === course - 1 || ix === length - 1, column, row, ix, iy };
}

/**
 * The brick layer over `color` (the recipe's noise and flecks so far):
 * mortar lines replace it, a brick keeps it as grain, shaded by its own
 * brightness and bevelled — lighter along its top and left edges, darker
 * along its foot and right.
 */
export function applyBrickLayer(
  color: RGB,
  x: number,
  y: number,
  size: number,
  seed: number,
  layer: IBrickLayer,
): RGB {
  const texel: IBrickTexel = brickTexelAt(x, y, size, layer);
  if (texel.mortar) {
    // A little grit in the mortar, never enough to break the line
    const grit: number = hashLatticePoint((seed + 0x40a7) >>> 0, x, y);
    return scale(layer.mortar, 0.95 + grit * 0.08);
  }
  const brick: number = hashLatticePoint((seed + 0xb41c) >>> 0, texel.column, texel.row);
  let factor: number = 1 + (brick - 0.5) * 2 * layer.shade;
  if (texel.iy === 0) {
    factor *= 1.12;
  } else if (texel.iy === layer.course - 2) {
    factor *= 0.86;
  }
  if (texel.ix === 0) {
    factor *= 1.05;
  } else if (texel.ix === layer.length - 2) {
    factor *= 0.93;
  }
  return scale(color, factor);
}

/** The stone nearest a pixel and how far it is from the next one. */
export interface IFieldstoneTexel {
  /** The stone's cell (wrapped into the texture), which picks its tone. */
  readonly cell: readonly [number, number];
  /** Offset of the pixel from the stone's centre, in pixels. */
  readonly offset: readonly [number, number];
  /** How far the pixel lies from the boundary with the next stone, in pixels (0 on it). */
  readonly edge: number;
}

/**
 * Cellular noise over a `size`-pixel texture of `cells`² stones: the stone
 * whose jittered centre is nearest the pixel (wrapping at the texture edge)
 * and how far the pixel is from the boundary with the second nearest.
 */
export function fieldstoneTexelAt(
  x: number,
  y: number,
  size: number,
  seed: number,
  cells: number,
): IFieldstoneTexel {
  const cell_size: number = size / cells;
  const px: number = x + 0.5;
  const py: number = y + 0.5;
  const gx: number = Math.floor(px / cell_size);
  const gy: number = Math.floor(py / cell_size);
  let nearest = Infinity;
  let second = Infinity;
  let cell: [number, number] = [0, 0];
  let offset: [number, number] = [0, 0];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx: number = gx + dx;
      const cy: number = gy + dy;
      const wx: number = positiveModulo(cx, cells);
      const wy: number = positiveModulo(cy, cells);
      // Jittered well inside the cell, so no stone shrinks to a sliver
      const fx: number = (cx + 0.15 + 0.7 * hashLatticePoint(seed, wx, wy)) * cell_size;
      const fy: number = (cy + 0.15 + 0.7 * hashLatticePoint((seed + 1) >>> 0, wx, wy)) * cell_size;
      const distance: number = Math.hypot(px - fx, py - fy);
      if (distance < nearest) {
        second = nearest;
        nearest = distance;
        cell = [wx, wy];
        offset = [px - fx, py - fy];
      } else if (distance < second) {
        second = distance;
      }
    }
  }
  return { cell, offset, edge: (second - nearest) / 2 };
}

/**
 * The fieldstone layer: mortar where two stones meet, otherwise the
 * stone's own tone, rounded (darker towards its rim, lit from the upper
 * left) and keeping the brightness grain of `color` relative to the
 * recipe's `base`.
 */
export function applyFieldstoneLayer(
  color: RGB,
  base: RGB,
  x: number,
  y: number,
  size: number,
  seed: number,
  layer: IFieldstoneLayer,
): RGB {
  const texel: IFieldstoneTexel = fieldstoneTexelAt(x, y, size, seed, layer.cells);
  const grain: number = luma(color) / Math.max(1, luma(base));
  if (texel.edge < layer.mortar_width / 2) {
    return scale(layer.mortar, 0.8 + 0.2 * grain);
  }
  const cell_size: number = size / layer.cells;
  const toneRoll: number = hashLatticePoint((seed + 2) >>> 0, texel.cell[0], texel.cell[1]);
  const tone: RGB = layer.tones[Math.floor(toneRoll * layer.tones.length)] ?? base;
  // Rounded: the rim (near the mortar) falls away into shadow
  const rim: number = Math.min(1, texel.edge / (cell_size * 0.3));
  // Lit from the upper left (y runs down the image)
  const light: number = Math.max(
    -1,
    Math.min(1, -(texel.offset[0] + texel.offset[1]) / (cell_size * 0.7)),
  );
  const relief: number = layer.relief ?? 1;
  const factor: number = (1 + relief * (0.34 * (Math.sqrt(rim) - 1) + 0.14 * light)) * grain;
  return scale(tone, factor);
}
