// surface-motifs.ts
//
// Motifs: little hand-drawn shapes — a tuft of grass blades, a meadow
// flower, a pebble, a fallen leaf — scattered over a surface the way a
// pixel artist dots them over a tile, instead of per-pixel speckle. Each
// motif layer lays a grid over the texture, one candidate per cell, kept
// with the layer's chance and jittered inside its cell, so the motifs are
// spread evenly without clumping. The grid divides the texture and a motif
// running over the edge wraps to the far side, so the texture still tiles.
// Pure pixel maths over the renderer's RGB buffer (render-surface-texture.ts).

import { hashLatticePoint } from "@lorahworld/common/Terrain";
import { wrapPixel, type RGB } from "./pixel-image";

/**
 * One motif layer of a surface recipe. Its `shape` is rows of keys: `c`
 * takes the motif's `color`, `a` its `accent` (a blade's shaded root, a
 * flower's eye, a pebble's shadow), `.` leaves the surface beneath.
 */
export interface ISurfaceMotif {
  readonly shape: readonly string[];
  readonly color: RGB;
  readonly accent: RGB;
  /** Pixels per side of the grid cell each motif may sit in. */
  readonly cell: number;
  /** Chance a cell holds a motif. */
  readonly chance: number;
}

/** How far a motif's pixels are drawn towards its colours (the surface shows through the rest). */
export const MOTIF_BLEND = 0.85 as const satisfies number;

/** A tuft of grass: two blade tips over a stem, its root in shade. */
export const GRASS_TUFT: readonly string[] = ["c.c", ".c.", ".a."];
/** A pair of blades, one taller than the other. */
export const GRASS_BLADES: readonly string[] = ["c..", "c.c", ".a."];
/** A tiny meadow flower: four petals round its eye. */
export const MEADOW_FLOWER: readonly string[] = [".c.", "cac", ".c."];
/** A pebble: lit on top, shadowed beneath. */
export const PEBBLE: readonly string[] = ["cc", "aa"];
/** A fallen leaf, its far half darker. */
export const FALLEN_LEAF: readonly string[] = ["cc.", ".ca"];
/** A wind-ruffled drift line in snow (or sand), shadowed under its crest. */
export const DRIFT: readonly string[] = ["ccc", ".a."];

/** Where a motif of a layer is anchored, if its cell holds one. */
export interface IMotifPlacement {
  readonly x: number;
  readonly y: number;
}

/** The salted seed of one motif layer of a recipe, for its own rolls. */
function layerSeed(recipe_seed: number, layer_index: number, salt: number): number {
  return (Math.imul(recipe_seed, 31) + Math.imul(layer_index + 1, 0x2545f491) + salt) >>> 0;
}

/**
 * Where the motifs of one layer sit in a `size`-pixel texture: one roll per
 * grid cell (the grid divides the texture, so the scatter tiles), each kept
 * motif jittered inside its cell. Deterministic in the seed.
 */
export function motifPlacements(
  motif: ISurfaceMotif,
  size: number,
  recipe_seed: number,
  layer_index: number,
): IMotifPlacement[] {
  const cells: number = Math.max(1, Math.round(size / Math.max(1, motif.cell)));
  const cell_size: number = size / cells;
  const keep_seed: number = layerSeed(recipe_seed, layer_index, 0x7f4a7c15);
  const x_seed: number = layerSeed(recipe_seed, layer_index, 0x3c6ef372);
  const y_seed: number = layerSeed(recipe_seed, layer_index, 0x1b873593);
  const placements: IMotifPlacement[] = [];
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      if (hashLatticePoint(keep_seed, cx, cy) >= motif.chance) {
        continue;
      }
      placements.push({
        x: Math.floor(cx * cell_size + hashLatticePoint(x_seed, cx, cy) * cell_size),
        y: Math.floor(cy * cell_size + hashLatticePoint(y_seed, cx, cy) * cell_size),
      });
    }
  }
  return placements;
}

/**
 * Draws every motif layer into `pixels` (row-major RGB floats, `size`²
 * pixels) in order, later layers over earlier ones, wrapping at the edge.
 * Mutates `pixels`.
 */
export function applySurfaceMotifs(
  pixels: Float32Array,
  size: number,
  recipe_seed: number,
  motifs: readonly ISurfaceMotif[],
): void {
  motifs.forEach((motif, layer_index): void => {
    for (const { x, y } of motifPlacements(motif, size, recipe_seed, layer_index)) {
      motif.shape.forEach((row, dy): void => {
        for (let dx = 0; dx < row.length; dx++) {
          const key: string = row[dx]!;
          if (key === ".") {
            continue;
          }
          const target: RGB = key === "a" ? motif.accent : motif.color;
          const offset: number = (wrapPixel(y + dy, size) * size + wrapPixel(x + dx, size)) * 3;
          for (let channel = 0; channel < 3; channel++) {
            const here: number = pixels[offset + channel]!;
            pixels[offset + channel] = here + (target[channel]! - here) * MOTIF_BLEND;
          }
        }
      });
    }
  });
}
