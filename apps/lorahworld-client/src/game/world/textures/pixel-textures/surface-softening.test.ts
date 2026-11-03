import { describe, expect, it } from "bun:test";
import { DEFAULT_SURFACE_SOFTNESS, softenSurfacePixels } from "./surface-softening";

/** A `size`² grey RGB buffer with one bright pixel at (x, y). */
function withSpeck(size: number, x: number, y: number): Float32Array {
  const pixels = new Float32Array(size * size * 3).fill(100);
  const offset = (y * size + x) * 3;
  pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = 200;
  return pixels;
}

function red(pixels: Float32Array, size: number, x: number, y: number): number {
  return pixels[(y * size + x) * 3]!;
}

describe("softenSurfacePixels", () => {
  it("melts a lone speck into its neighbours", () => {
    const size = 8;
    const soft = softenSurfacePixels(withSpeck(size, 3, 3), size, 1);
    // A full blur keeps a quarter of the speck where it was...
    expect(red(soft, size, 3, 3)).toBeCloseTo(125, 5);
    // ...and hands an eighth to each side and a sixteenth to each corner
    expect(red(soft, size, 4, 3)).toBeCloseTo(112.5, 5);
    expect(red(soft, size, 4, 4)).toBeCloseTo(106.25, 5);
    expect(red(soft, size, 6, 6)).toBeCloseTo(100, 5);
  });

  it("blends only part of the way at a partial softness, and not at all at 0", () => {
    const size = 8;
    const speck = withSpeck(size, 2, 5);
    expect(red(softenSurfacePixels(speck, size, 0.5), size, 2, 5)).toBeCloseTo(162.5, 5);
    const crisp = softenSurfacePixels(speck, size, 0);
    expect([...crisp]).toEqual([...speck]);
    expect(crisp).not.toBe(speck);
  });

  it("wraps at the edge, so a tile stays seamless", () => {
    const size = 8;
    const soft = softenSurfacePixels(withSpeck(size, 0, 0), size, 1);
    // The speck in the top-left corner bleeds into the opposite edges
    expect(red(soft, size, size - 1, 0)).toBeCloseTo(112.5, 5);
    expect(red(soft, size, 0, size - 1)).toBeCloseTo(112.5, 5);
    expect(red(soft, size, size - 1, size - 1)).toBeCloseTo(106.25, 5);
  });

  it("keeps a flat surface flat and conserves its overall colour", () => {
    const size = 16;
    const pixels = new Float32Array(size * size * 3);
    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = (i * 37) % 251;
    }
    const soft = softenSurfacePixels(pixels, size, DEFAULT_SURFACE_SOFTNESS);
    const sum = (buffer: Float32Array): number => buffer.reduce((total, value) => total + value, 0);
    expect(sum(soft)).toBeCloseTo(sum(pixels), 0);
    const flat = softenSurfacePixels(new Float32Array(size * size * 3).fill(42), size, 1);
    expect(flat.every((value) => Math.abs(value - 42) < 1e-4)).toBe(true);
  });
});
