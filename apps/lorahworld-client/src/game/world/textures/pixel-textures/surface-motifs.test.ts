import { describe, expect, it } from "bun:test";
import {
  applySurfaceMotifs,
  DRIFT,
  FALLEN_LEAF,
  GRASS_BLADES,
  GRASS_TUFT,
  MEADOW_FLOWER,
  MOTIF_BLEND,
  motifPlacements,
  PEBBLE,
  type ISurfaceMotif,
} from "./surface-motifs";

const TUFT: ISurfaceMotif = {
  shape: GRASS_TUFT,
  color: [200, 220, 120],
  accent: [40, 80, 30],
  cell: 8,
  chance: 0.6,
};

describe("motif shapes", () => {
  it("are rectangular rows of colour, accent and gaps", () => {
    for (const shape of [GRASS_TUFT, GRASS_BLADES, MEADOW_FLOWER, PEBBLE, FALLEN_LEAF, DRIFT]) {
      expect(shape.length).toBeGreaterThan(0);
      for (const row of shape) {
        expect(row).toHaveLength(shape[0]!.length);
        expect(row).toMatch(/^[ca.]+$/);
      }
      expect(shape.join("")).toContain("c");
    }
  });
});

describe("motifPlacements", () => {
  it("rolls at most one motif per grid cell, inside its cell", () => {
    const size = 64;
    const placements = motifPlacements(TUFT, size, 0x6ea5, 0);
    const cells = new Set<string>();
    for (const { x, y } of placements) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(size);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(size);
      const cell = `${Math.floor(x / TUFT.cell)},${Math.floor(y / TUFT.cell)}`;
      expect(cells.has(cell)).toBe(false);
      cells.add(cell);
    }
    // About the layer's chance of the 64 cells hold one
    expect(placements.length).toBeGreaterThan(64 * 0.4);
    expect(placements.length).toBeLessThan(64 * 0.8);
  });

  it("is deterministic, and differs between layers and recipes", () => {
    const a = motifPlacements(TUFT, 64, 7, 0);
    expect(motifPlacements(TUFT, 64, 7, 0)).toEqual(a);
    expect(motifPlacements(TUFT, 64, 7, 1)).not.toEqual(a);
    expect(motifPlacements(TUFT, 64, 8, 0)).not.toEqual(a);
  });

  it("keeps none at chance 0 and every cell at chance 1", () => {
    expect(motifPlacements({ ...TUFT, chance: 0 }, 32, 1, 0)).toHaveLength(0);
    expect(motifPlacements({ ...TUFT, chance: 1 }, 32, 1, 0)).toHaveLength(16);
    // A grid coarser than the texture still gets its one cell
    expect(motifPlacements({ ...TUFT, cell: 64, chance: 1 }, 16, 1, 0)).toHaveLength(1);
  });
});

describe("applySurfaceMotifs", () => {
  it("draws each motif's colour and accent over the surface, wrapping at the edge", () => {
    const size = 16;
    const pixels = new Float32Array(size * size * 3).fill(100);
    const motif: ISurfaceMotif = { ...TUFT, cell: 16, chance: 1 };
    applySurfaceMotifs(pixels, size, 3, [motif]);
    const [placement] = motifPlacements(motif, size, 3, 0);
    const { x, y } = placement!;
    const redAt = (px: number, py: number): number =>
      pixels[(((py % size) * size) + (px % size)) * 3]!;
    const toward = (target: number): number => 100 + (target - 100) * MOTIF_BLEND;
    // GRASS_TUFT: "c.c" / ".c." / ".a."
    expect(redAt(x, y)).toBeCloseTo(toward(200), 4);
    expect(redAt(x + 2, y)).toBeCloseTo(toward(200), 4);
    expect(redAt(x + 1, y + 1)).toBeCloseTo(toward(200), 4);
    expect(redAt(x + 1, y + 2)).toBeCloseTo(toward(40), 4);
    expect(redAt(x + 1, y)).toBeCloseTo(100, 4);
    const touched = [...pixels].filter((_, i) => i % 3 === 0 && pixels[i] !== 100);
    expect(touched).toHaveLength(4);
  });
});
