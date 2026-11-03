import { describe, expect, it } from "bun:test";
import { MeshStandardMaterial, type BufferGeometry } from "three";
import {
  CHAIR_BACK_HEIGHT,
  CHAIR_SEAT_HEIGHT,
  TABLE_HEIGHT,
  WINDOW_FRAME_DEPTH,
  WINDOW_FRAME_GROUP,
  WINDOW_GLASS_GROUP,
  createChairGeometry,
  createTableGeometry,
  createWindowGeometry,
  createWindowMaterial,
} from "./village-block-appearance";
import { createBlockMaterial, getBlockShapeGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";
import { shapedMasonryStone } from "./masonry-block-appearance";
import { blockWeatherProfile, WEATHERPROOF_BLOCK } from "./weather/block-weather-profile";

/** The vertices of one geometry group (or every vertex), as [x, y, z]. */
function vertices(geometry: BufferGeometry, group?: number): [number, number, number][] {
  const positions = geometry.getAttribute("position");
  const range = group === undefined ? { start: 0, count: positions.count } : geometry.groups[group]!;
  const out: [number, number, number][] = [];
  for (let i = range.start; i < range.start + range.count; i++) {
    out.push([positions.getX(i), positions.getY(i), positions.getZ(i)]);
  }
  return out;
}

describe("the glass window", () => {
  it("fills its cell's face with an oak frame round a pane of glass in a group of its own", () => {
    const geometry = createWindowGeometry();
    expect(geometry.groups.map((group) => group.materialIndex)).toEqual([
      WINDOW_FRAME_GROUP,
      WINDOW_GLASS_GROUP,
    ]);
    const frame = vertices(geometry, WINDOW_FRAME_GROUP);
    expect(Math.min(...frame.map(([x]) => x))).toBeCloseTo(-0.5, 5);
    expect(Math.max(...frame.map(([x]) => x))).toBeCloseTo(0.5, 5);
    expect(Math.min(...frame.map(([, y]) => y))).toBeCloseTo(0, 5);
    expect(Math.max(...frame.map(([, y]) => y))).toBeCloseTo(1, 5);
    // Upright across the middle of the cell: thin through the wall
    for (const [, , z] of frame) {
      expect(Math.abs(z)).toBeLessThan(WINDOW_FRAME_DEPTH);
    }
    // The glass sits inside the frame
    const glass = vertices(geometry, WINDOW_GLASS_GROUP);
    for (const [x, y, z] of glass) {
      expect(Math.abs(x)).toBeLessThan(0.5);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(1);
      expect(Math.abs(z)).toBeLessThan(0.05);
    }
  });

  it("is clear glass that never hides what is behind it, and stays dry in the rain", () => {
    const [oak, glass] = createWindowMaterial();
    expect(oak!.transparent).toBe(false);
    expect(glass!.transparent).toBe(true);
    expect(glass!.opacity).toBeLessThan(0.5);
    expect(glass!.depthWrite).toBe(false);
    expect(blockWeatherProfile("GLASS_WINDOW", WINDOW_GLASS_GROUP)).toEqual(WEATHERPROOF_BLOCK);
    expect(blockWeatherProfile("GLASS_WINDOW", WINDOW_FRAME_GROUP).wet).toBe(1);
  });

  it("is what the block renderer draws a window with, turned by its facing", () => {
    const geometry = getBlockShapeGeometry("window");
    const material = createBlockMaterial("GLASS_WINDOW");
    expect(Array.isArray(material)).toBe(true);
    expect((material as MeshStandardMaterial[]).length).toBe(geometry.groups.length);
    const south = computeBlockInstancePlacement("GLASS_WINDOW", [0, 0, 0], undefined, "south");
    const east = computeBlockInstancePlacement("GLASS_WINDOW", [0, 0, 0], undefined, "east");
    expect(east.yaw).not.toBeCloseTo(south.yaw, 5);
  });
});

describe("the oak table and chair", () => {
  it("stand on the floor inside their cell, the table's top at table height", () => {
    for (const geometry of [createTableGeometry(), createChairGeometry()]) {
      const points = vertices(geometry);
      expect(Math.min(...points.map(([, y]) => y))).toBeCloseTo(0, 5);
      for (const [x, , z] of points) {
        expect(Math.abs(x)).toBeLessThan(0.5);
        expect(Math.abs(z)).toBeLessThan(0.5);
      }
    }
    const table = vertices(createTableGeometry());
    expect(Math.max(...table.map(([, y]) => y))).toBeCloseTo(TABLE_HEIGHT, 5);
  });

  it("puts the chair's back behind its seat, to the north, rising above it", () => {
    const points = vertices(createChairGeometry());
    const high = points.filter(([, y]) => y > CHAIR_SEAT_HEIGHT + 0.05);
    expect(high.length).toBeGreaterThan(0);
    for (const [, , z] of high) {
      expect(z).toBeLessThan(0);
    }
    expect(Math.max(...points.map(([, y]) => y))).toBeCloseTo(CHAIR_BACK_HEIGHT, 5);
  });

  it("stands square at its own size: a chair turned by its facing, a table not turned at all", () => {
    const chair = computeBlockInstancePlacement("OAK_CHAIR", [4, 2, 9], undefined, "west");
    expect(chair.scale).toBe(1);
    expect(chair.position[1]).toBe(2);
    const table = computeBlockInstancePlacement("OAK_TABLE", [4, 2, 9]);
    expect(table.yaw).toBe(0);
    expect(table.scale).toBe(1);
    expect(createBlockMaterial("OAK_TABLE")).toBeInstanceOf(MeshStandardMaterial);
  });
});

describe("the village's stairs", () => {
  it("are cut from their own cubes: oak stairs from the oak planks, thatch stairs from the thatch", () => {
    expect(shapedMasonryStone("OAK_STAIRS")).toBe("OAK_PLANKS");
    expect(shapedMasonryStone("THATCH_STAIRS")).toBe("THATCH");
    expect(shapedMasonryStone("STONE_STAIRS")).toBe("STONE_BRICKS");
    expect(shapedMasonryStone("CASTLE_STAIRS")).toBe("CASTLE_WALL");
  });

  it("thatch takes the rain like straw, not like stone", () => {
    expect(blockWeatherProfile("THATCH").wet).toBeLessThan(1);
    expect(blockWeatherProfile("THATCH_STAIRS").wet).toBe(blockWeatherProfile("THATCH").wet);
    expect(blockWeatherProfile("CLAY_BRICKS").wet).toBe(1);
  });
});
