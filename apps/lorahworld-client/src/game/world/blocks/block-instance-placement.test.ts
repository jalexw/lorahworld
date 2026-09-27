import { describe, expect, it } from "bun:test";
import {
  BLOCK_TYPES,
  BUSH_DISPLAY_SCALE,
  getBlockDisplayScale,
  getBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import {
  DECORATION_MAX_SCALE,
  DECORATION_MIN_SCALE,
  computeBlockInstancePlacement,
  getBlockVariantCount,
} from "./block-instance-placement";

describe("computeBlockInstancePlacement", () => {
  it("centres cubes in their cell, unrotated and unscaled", () => {
    const placement = computeBlockInstancePlacement("DIRT", [3, -2, 7]);
    expect(placement).toEqual({
      position: [3.5, -1.5, 7.5],
      yaw: 0,
      scale: 1,
      variant: 0,
    });
  });

  it("stands non-cubic shapes on the cell floor with a hashed yaw and size", () => {
    for (const block_type of [
      "TALL_GRASS",
      "FLOWER",
      "STONES",
      "BUSH",
      "BERRY_BUSH",
    ] as const) {
      const placement = computeBlockInstancePlacement(block_type, [3, 2, 7]);
      const display_scale = getBlockDisplayScale(block_type);
      expect(placement.position).toEqual([3.5, 2, 7.5]);
      expect(placement.yaw).toBeGreaterThanOrEqual(0);
      expect(placement.yaw).toBeLessThan(Math.PI * 2);
      expect(placement.scale).toBeGreaterThanOrEqual(
        display_scale * DECORATION_MIN_SCALE,
      );
      expect(placement.scale).toBeLessThanOrEqual(
        display_scale * DECORATION_MAX_SCALE,
      );
    }
  });

  it("draws the bushes at their display scale, still standing on the cell floor", () => {
    expect(BUSH_DISPLAY_SCALE).toBeGreaterThan(1);
    for (const block_type of ["BUSH", "BERRY_BUSH"] as const) {
      expect(getBlockDisplayScale(block_type)).toBe(BUSH_DISPLAY_SCALE);
      for (let i = 0; i < 50; i++) {
        const placement = computeBlockInstancePlacement(block_type, [i, 1, -i]);
        expect(placement.position[1]).toBe(1);
        expect(placement.scale).toBeGreaterThanOrEqual(
          BUSH_DISPLAY_SCALE * DECORATION_MIN_SCALE,
        );
        expect(placement.scale).toBeLessThanOrEqual(BUSH_DISPLAY_SCALE);
      }
    }
    // Types without a display scale keep the plain per-cell variation
    expect(getBlockDisplayScale("TALL_GRASS")).toBe(1);
    expect(getBlockDisplayScale("DIRT")).toBe(1);
  });

  it("is deterministic per cell and varies between cells", () => {
    const a = computeBlockInstancePlacement("TALL_GRASS", [0, 0, 0]);
    expect(computeBlockInstancePlacement("TALL_GRASS", [0, 0, 0])).toEqual(a);
    const yaws = new Set<number>();
    for (let x = 0; x < 20; x++) {
      yaws.add(computeBlockInstancePlacement("TALL_GRASS", [x, 0, 0]).yaw);
    }
    expect(yaws.size).toBeGreaterThan(10);
  });

  it("picks a variant within the type's variant count, covering every variant", () => {
    for (const block_type of BLOCK_TYPES) {
      const count = getBlockVariantCount(block_type);
      expect(count).toBeGreaterThanOrEqual(1);
      if (getBlockTypeDefinition(block_type).shape === "cube") {
        expect(count).toBe(1);
      }
      const seen = new Set<number>();
      for (let i = 0; i < 200; i++) {
        const { variant } = computeBlockInstancePlacement(block_type, [i, 0, -i]);
        expect(Number.isInteger(variant)).toBe(true);
        expect(variant).toBeGreaterThanOrEqual(0);
        expect(variant).toBeLessThan(count);
        seen.add(variant);
      }
      expect(seen.size).toBe(count);
    }
    // Mushrooms come up red or brown, ferns all alike
    expect(getBlockVariantCount("MUSHROOM")).toBe(2);
    expect(getBlockVariantCount("FERN")).toBe(1);
  });
});
