import { describe, expect, it } from "bun:test";
import {
  BLOCK_FACINGS,
  BLOCK_TYPES,
  BUSH_DISPLAY_SCALE,
  DEMON_BANNER_DISPLAY_SCALE,
  DEMON_THRONE_DISPLAY_SCALE,
  blockFacingStep,
  createWorldBlock,
  getBlockGrowthStageCount,
  getBlockDisplayScale,
  getBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import {
  DECORATION_MAX_SCALE,
  DECORATION_MIN_SCALE,
  computeBlockInstancePlacement,
  getBlockVariantCount,
  orientableBlockYaw,
} from "./block-instance-placement";
import { blockInstancePlacementOf } from "./block-instance-groups";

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
      // A growing block's looks are its growth stages (the hive's too);
      // every other cube has one look
      const stages = getBlockGrowthStageCount(block_type);
      if (stages !== null) {
        expect(count).toBe(stages);
      } else if (getBlockTypeDefinition(block_type).shape === "cube") {
        expect(count).toBe(1);
      }
      const seen = new Set<number>();
      for (let i = 0; i < 200; i++) {
        const { variant } = computeBlockInstancePlacement(
          block_type,
          [i, 0, -i],
          stages !== null ? i % stages : undefined,
        );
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

  it("draws a growing block's stage as its variant", () => {
    expect(getBlockVariantCount("WHEAT")).toBe(5);
    expect(getBlockVariantCount("BEE_HIVE")).toBe(5);
    expect(computeBlockInstancePlacement("WHEAT", [0, 0, 0], 3).variant).toBe(3);
    expect(computeBlockInstancePlacement("WHEAT", [0, 0, 0]).variant).toBe(0);
    expect(computeBlockInstancePlacement("BEE_HIVE", [0, 0, 0], 99).variant).toBe(4);
  });

  it("lays farm soil and crops square in their cell so a field's furrows line up", () => {
    for (const block_type of ["TILLED_SOIL", "WHEAT"] as const) {
      for (let i = 0; i < 20; i++) {
        const placement = computeBlockInstancePlacement(block_type, [i, 2, -i], 1);
        expect(placement.position).toEqual([i + 0.5, 2, -i + 0.5]);
        expect(placement.yaw).toBe(0);
        expect(placement.scale).toBe(1);
      }
    }
  });

  it("lays the castle's carpet square, and stands its banners and throne facing south at their size", () => {
    for (let i = 0; i < 20; i++) {
      expect(computeBlockInstancePlacement("ROYAL_CARPET", [i, 0, -i])).toEqual({
        position: [i + 0.5, 0, -i + 0.5],
        yaw: 0,
        scale: 1,
        variant: 0,
      });
      for (const [block_type, scale] of [
        ["DEMON_BANNER", DEMON_BANNER_DISPLAY_SCALE],
        ["DEMON_THRONE", DEMON_THRONE_DISPLAY_SCALE],
      ] as const) {
        expect(computeBlockInstancePlacement(block_type, [i, 0, 2 * i])).toEqual({
          position: [i + 0.5, 0, 2 * i + 0.5],
          yaw: 0,
          scale,
          variant: 0,
        });
      }
    }
  });

  it("turns a hive's entrance to one of the four sides, centred in its cell", () => {
    const yaws = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const placement = computeBlockInstancePlacement("BEE_HIVE", [i, 3, 2 * i], 4);
      expect(placement.position).toEqual([i + 0.5, 3.5, 2 * i + 0.5]);
      expect(placement.scale).toBe(1);
      expect(Math.round(placement.yaw / (Math.PI / 2)) * (Math.PI / 2)).toBeCloseTo(placement.yaw);
      yaws.add(placement.yaw);
    }
    expect(yaws.size).toBeGreaterThan(1);
  });

  it("stands stairs, battlements and chests square on the cell floor, unscaled", () => {
    for (const block_type of ["STONE_STAIRS", "STONE_BATTLEMENT", "CHEST"] as const) {
      for (let i = 0; i < 20; i++) {
        expect(computeBlockInstancePlacement(block_type, [i, 3, -2 * i])).toEqual({
          position: [i + 0.5, 3, -2 * i + 0.5],
          yaw: 0, // facing south, as authored (a battlement has no facing)
          scale: 1,
          variant: 0,
        });
      }
    }
    // The dressed-stone cubes fill their cell like any cube
    expect(computeBlockInstancePlacement("STONE_BRICKS", [1, 2, 3])).toEqual({
      position: [1.5, 2.5, 3.5],
      yaw: 0,
      scale: 1,
      variant: 0,
    });
  });

  it("turns an orientable block's front (authored to the south, +z) to its facing", () => {
    for (const block_type of ["STONE_STAIRS", "CHEST"] as const) {
      for (const facing of BLOCK_FACINGS) {
        const { yaw, position } = computeBlockInstancePlacement(block_type, [4, 0, 4], undefined, facing);
        expect(position).toEqual([4.5, 0, 4.5]);
        // Rotating +z by the yaw about +y (three.js's convention) lands on the facing's step
        const [dx, dz] = blockFacingStep(facing);
        expect(Math.sin(yaw)).toBeCloseTo(dx, 10);
        expect(Math.cos(yaw)).toBeCloseTo(dz, 10);
      }
    }
    // A chest facing east has its front (its latch) towards +x
    expect(Math.sin(computeBlockInstancePlacement("CHEST", [0, 0, 0], undefined, "east").yaw)).toBeCloseTo(1, 10);
    // Types without a facing ignore one
    expect(orientableBlockYaw("STONE_BATTLEMENT", "east")).toBeNull();
    expect(computeBlockInstancePlacement("STONE_BATTLEMENT", [0, 0, 0], undefined, "east").yaw).toBe(0);
  });

  it("reads a placed block's facing off its definition", () => {
    const west = createWorldBlock("CHEST", [1, 1, 1], { facing: "west" });
    expect(blockInstancePlacementOf(west).yaw).toBeCloseTo(-Math.PI / 2, 10);
    const unset = createWorldBlock("STONE_STAIRS", [2, 1, 1]);
    expect(blockInstancePlacementOf(unset).yaw).toBe(0);
    const north = createWorldBlock("STONE_STAIRS", [3, 1, 1], { facing: "north" });
    expect(blockInstancePlacementOf(north).yaw).toBeCloseTo(Math.PI, 10);
  });
});
