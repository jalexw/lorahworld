import { describe, expect, it } from "bun:test";
import type { BufferGeometry } from "three";
import {
  FOUNTAIN_BASIN_RADIUS,
  FOUNTAIN_JET_TOP,
  FOUNTAIN_POOL_HEIGHT,
  FOUNTAIN_STONE_GROUP,
  FOUNTAIN_WATER_GROUP,
  createFountainGeometry,
  createFountainMaterial,
  fountainStoneColorAt,
} from "./fountain-block-appearance";
import { createBlockMaterial, getBlockShapeGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";
import { blockWeatherProfile, WEATHERPROOF_BLOCK } from "./weather/block-weather-profile";

/** The vertices of one geometry group, as [x, y, z]. */
function vertices(geometry: BufferGeometry, group: number): [number, number, number][] {
  const positions = geometry.getAttribute("position");
  const range = geometry.groups[group]!;
  const out: [number, number, number][] = [];
  for (let i = range.start; i < range.start + range.count; i++) {
    out.push([positions.getX(i), positions.getY(i), positions.getZ(i)]);
  }
  return out;
}

describe("the water fountain", () => {
  it("is stone and water in groups of their own, standing on the cell floor inside the cell", () => {
    const geometry = createFountainGeometry();
    expect(geometry.groups.map((group) => group.materialIndex)).toEqual([
      FOUNTAIN_STONE_GROUP,
      FOUNTAIN_WATER_GROUP,
    ]);
    const stone = vertices(geometry, FOUNTAIN_STONE_GROUP);
    expect(Math.min(...stone.map(([, y]) => y))).toBeCloseTo(0, 5);
    // The basin fills the cell's floor, nearly to its edges
    expect(Math.max(...stone.map(([x, , z]) => Math.hypot(x, z)))).toBeCloseTo(FOUNTAIN_BASIN_RADIUS, 2);
    const water = vertices(geometry, FOUNTAIN_WATER_GROUP);
    for (const [x, y, z] of water) {
      expect(Math.hypot(x, z)).toBeLessThan(FOUNTAIN_BASIN_RADIUS);
      expect(y).toBeGreaterThanOrEqual(FOUNTAIN_POOL_HEIGHT - 1e-6);
      expect(y).toBeLessThanOrEqual(1);
    }
    // The jet stands over the spout
    expect(Math.max(...water.map(([, y]) => y))).toBeGreaterThanOrEqual(FOUNTAIN_JET_TOP);
  });

  it("spills over the bowl's lip in thin streams, not a sheet all round", () => {
    const water = vertices(createFountainGeometry(), FOUNTAIN_WATER_GROUP);
    // Between the bowl's rim and the pool, the water is only where a stream falls
    const falling = water.filter(([, y]) => y > FOUNTAIN_POOL_HEIGHT + 0.05 && y < 0.6);
    const angles = new Set(falling.map(([x, , z]) => Math.round((Math.atan2(z, x) + Math.PI) * 10)));
    expect(falling.length).toBeGreaterThan(0);
    // Eight streams a sixth of a radian wide cover well under half the way round
    expect(angles.size).toBeLessThan(32);
  });

  it("is drawn with clear, glossy water that never hides what is behind it, dry in the rain", () => {
    const [stone, water] = createFountainMaterial();
    expect(stone!.transparent).toBe(false);
    expect(stone!.vertexColors).toBe(true);
    expect(water!.transparent).toBe(true);
    expect(water!.depthWrite).toBe(false);
    expect(water!.roughness).toBeLessThan(0.2);
    expect(blockWeatherProfile("FOUNTAIN", FOUNTAIN_WATER_GROUP)).toBe(WEATHERPROOF_BLOCK);
    expect(blockWeatherProfile("FOUNTAIN", FOUNTAIN_STONE_GROUP).wet).toBeGreaterThan(0);
    const material = createBlockMaterial("FOUNTAIN");
    expect(Array.isArray(material) && material.length).toBe(2);
  });

  it("paints moss round its foot and a lighter lip on its rim", () => {
    const foot = fountainStoneColorAt(0.46, 0.01, 0);
    const lip = fountainStoneColorAt(0.46, 0.35, 0);
    const wall = fountainStoneColorAt(0.45, 0.2, 0);
    // Moss is greener than the stone; the lip brighter than the wall
    expect(foot[1] - foot[0]).toBeGreaterThan(wall[1] - wall[0]);
    expect(lip[0] + lip[1] + lip[2]).toBeGreaterThan(wall[0] + wall[1] + wall[2]);
  });

  it("stands square on its cell's floor, unturned", () => {
    expect(getBlockShapeGeometry("fountain")).toBe(getBlockShapeGeometry("fountain"));
    const placement = computeBlockInstancePlacement("FOUNTAIN", [3, 2, -4]);
    expect(placement.position).toEqual([3.5, 2, -3.5]);
    expect(placement.yaw).toBe(0);
    expect(placement.scale).toBe(1);
  });
});
