import { describe, expect, it } from "bun:test";
import { Color, MeshStandardMaterial, type BufferGeometry } from "three";
import {
  createFlowerPotGeometry,
  createLanternGeometry,
  createLanternMaterial,
  FLOWER_POT_PETAL_COLOR,
  LANTERN_BODY_GROUP,
  LANTERN_GLASS_CENTER_Y,
  LANTERN_GLASS_GROUP,
} from "./cottage-block-appearance";
import { createBlockMaterial, getBlockShapeGeometry } from "./block-appearance";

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

describe("the flower pot", () => {
  it("stands on the floor, a pot narrower than its cell with a bloom on top", () => {
    const geometry = createFlowerPotGeometry();
    const points = vertices(geometry);
    expect(Math.min(...points.map(([, y]) => y))).toBeCloseTo(0, 5);
    expect(Math.max(...points.map(([, y]) => y))).toBeGreaterThan(0.55);
    expect(Math.max(...points.map(([, y]) => y))).toBeLessThan(0.75);
    expect(Math.max(...points.map(([x, , z]) => Math.hypot(x, z)))).toBeLessThan(0.3);
    // The petals' pink is baked into the vertex colours
    const colors = geometry.getAttribute("color");
    const petal = new Color(FLOWER_POT_PETAL_COLOR);
    let pink = 0;
    for (let i = 0; i < colors.count; i++) {
      if (Math.abs(colors.getX(i) - petal.r) < 1e-6 && Math.abs(colors.getY(i) - petal.g) < 1e-6) {
        pink++;
      }
    }
    expect(pink).toBeGreaterThan(0);
  });
});

describe("the lantern", () => {
  it("is an iron frame and a glass core, the glass in a group of its own round its light", () => {
    const geometry = createLanternGeometry();
    expect(geometry.groups.map((group) => group.materialIndex)).toEqual([
      LANTERN_BODY_GROUP,
      LANTERN_GLASS_GROUP,
    ]);
    const glass = vertices(geometry, LANTERN_GLASS_GROUP);
    const glassYs = glass.map(([, y]) => y);
    expect(Math.min(...glassYs)).toBeLessThan(LANTERN_GLASS_CENTER_Y);
    expect(Math.max(...glassYs)).toBeGreaterThan(LANTERN_GLASS_CENTER_Y);
    // The frame stands on the floor and rises above the glass to its handle
    const frameYs = vertices(geometry, LANTERN_BODY_GROUP).map(([, y]) => y);
    expect(Math.min(...frameYs)).toBeCloseTo(0, 5);
    expect(Math.max(...frameYs)).toBeGreaterThan(Math.max(...glassYs));
  });

  it("glows through its glass, while its iron stays matte", () => {
    const [iron, glass] = createLanternMaterial();
    expect(iron!.emissiveIntensity === 0 || iron!.emissive.getHex() === 0).toBe(true);
    expect(glass!.emissive.getHex()).not.toBe(0);
    expect(glass!.emissiveIntensity).toBeGreaterThan(0.5);
  });

  it("is what the block renderer draws a lantern with, one material per group", () => {
    const geometry = getBlockShapeGeometry("lantern");
    const material = createBlockMaterial("LANTERN");
    expect(Array.isArray(material)).toBe(true);
    expect((material as MeshStandardMaterial[]).length).toBe(geometry.groups.length);
    expect(createBlockMaterial("FLOWER_POT")).toBeInstanceOf(MeshStandardMaterial);
  });
});
