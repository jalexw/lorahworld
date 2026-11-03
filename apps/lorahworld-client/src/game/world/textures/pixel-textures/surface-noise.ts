// surface-noise.ts
//
// The noise under every surface recipe: value noise that wraps at the
// texture edge (so a texture tiles seamlessly), its two-octave fractal and a
// per-pixel white noise for flecks. Lattice coordinates are hashed through
// the shared terrain-generator hash, so the look is the same in every
// browser.

import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { lerp, smoothstep } from "./pixel-image";

/**
 * Value noise that wraps every `period` lattice cells, so a texture sampled
 * across `period * cell_size` pixels tiles seamlessly.
 */
export function tileableValueNoise(
  seed: number,
  x: number,
  y: number,
  cell_size: number,
  period: number,
): number {
  const gx = Math.floor(x / cell_size);
  const gy = Math.floor(y / cell_size);
  const tx = smoothstep((x - gx * cell_size) / cell_size);
  const ty = smoothstep((y - gy * cell_size) / cell_size);
  const wrap = (v: number): number => ((v % period) + period) % period;
  const v00 = hashLatticePoint(seed, wrap(gx), wrap(gy));
  const v10 = hashLatticePoint(seed, wrap(gx + 1), wrap(gy));
  const v01 = hashLatticePoint(seed, wrap(gx), wrap(gy + 1));
  const v11 = hashLatticePoint(seed, wrap(gx + 1), wrap(gy + 1));
  return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty);
}

/**
 * Two octaves of tileable noise over a square texture of `size` pixels: a
 * broad octave (cells of `size / 4`) and a fine one (`size / 16`), each
 * wrapping at the texture edge.
 */
export function fractalTileableNoise(seed: number, x: number, y: number, size: number): number {
  const coarse_cell = Math.max(1, size / 4);
  const fine_cell = Math.max(1, size / 16);
  const coarse = tileableValueNoise(seed, x, y, coarse_cell, size / coarse_cell);
  const fine = tileableValueNoise(
    (seed + 0x9e3779b9) >>> 0,
    x,
    y,
    fine_cell,
    size / fine_cell,
  );
  return coarse * 0.65 + fine * 0.35;
}

/** Per-pixel white noise in [0, 1), deterministic in the seed. */
export function speckle(seed: number, x: number, y: number): number {
  return hashLatticePoint((seed + 0x51ec_c1e5) >>> 0, x, y);
}
