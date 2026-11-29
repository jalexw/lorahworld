import { describe, expect, it } from "bun:test";
import { Box3, Color, Vector3, type BufferGeometry } from "three";
import {
  BED_BAND_COLOR,
  BED_BLANKET_COLOR,
  BED_BLANKET_EDGE_Z,
  BED_FOOTBOARD_TOP,
  BED_HEADBOARD_TOP,
  BED_MATTRESS_TOP,
  BED_PILLOW_COLOR,
  createBedGeometry,
} from "./bed-block-appearance";
import { createBlockMaterial, getBlockShapeGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";
import { blockWeatherProfile } from "./weather/block-weather-profile";

function boundsOf(geometry: BufferGeometry): Box3 {
  return new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
}

/** The bounds of the vertices painted `color`. */
function paintedBounds(geometry: BufferGeometry, color: string): Box3 | null {
  const positions = geometry.getAttribute("position");
  const colors = geometry.getAttribute("color");
  const target = new Color(color);
  const box = new Box3();
  let found = false;
  for (let i = 0; i < positions.count; i++) {
    if (
      Math.abs(colors.getX(i) - target.r) < 1e-6 &&
      Math.abs(colors.getY(i) - target.g) < 1e-6 &&
      Math.abs(colors.getZ(i) - target.b) < 1e-6
    ) {
      box.expandByPoint(new Vector3(positions.getX(i), positions.getY(i), positions.getZ(i)));
      found = true;
    }
  }
  return found ? box : null;
}

describe("the bed", () => {
  it("keeps inside its cell, standing on the floor", () => {
    const box = boundsOf(createBedGeometry());
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeCloseTo(BED_HEADBOARD_TOP, 2);
    expect(box.max.y).toBeLessThan(1);
    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThanOrEqual(0.5);
  });

  it("has its headboard at the north, taller than the footboard at its foot (south, the side it faces)", () => {
    const geometry = createBedGeometry();
    const positions = geometry.getAttribute("position");
    let northTop = 0;
    let southTop = 0;
    for (let i = 0; i < positions.count; i++) {
      const z: number = positions.getZ(i);
      const y: number = positions.getY(i);
      if (z < -0.35) northTop = Math.max(northTop, y);
      if (z > 0.35) southTop = Math.max(southTop, y);
    }
    expect(northTop).toBeCloseTo(BED_HEADBOARD_TOP, 2);
    expect(southTop).toBeCloseTo(BED_FOOTBOARD_TOP, 3);
  });

  it("lays its pillow at the head, its red blanket over the foot, turned down with a cream band", () => {
    const geometry = createBedGeometry();
    const pillow = paintedBounds(geometry, BED_PILLOW_COLOR)!;
    const blanket = paintedBounds(geometry, BED_BLANKET_COLOR)!;
    const band = paintedBounds(geometry, BED_BAND_COLOR)!;
    expect(pillow.max.z).toBeLessThan(BED_BLANKET_EDGE_Z);
    expect(pillow.min.y).toBeGreaterThan(BED_MATTRESS_TOP - 0.01);
    expect(blanket.min.z).toBeCloseTo(BED_BLANKET_EDGE_Z, 5);
    expect(blanket.max.z).toBeGreaterThan(0.35);
    expect(blanket.max.y).toBeGreaterThan(BED_MATTRESS_TOP);
    expect(band.min.z).toBeLessThanOrEqual(BED_BLANKET_EDGE_Z + 0.001);
    expect(band.max.y).toBeGreaterThan(blanket.max.y);
  });

  it("is drawn from the shared shape geometry in flat-shaded vertex colours, and wets like cloth", () => {
    expect(getBlockShapeGeometry("bed").getAttribute("color")).toBeDefined();
    const material = createBlockMaterial("BED");
    expect(Array.isArray(material)).toBe(false);
    expect(blockWeatherProfile("BED", 0)).toEqual(blockWeatherProfile("WOVEN_RUG", 0));
  });

  it("stands square on its cell floor, its foot turned the way it faces", () => {
    const south = computeBlockInstancePlacement("BED", [3, 2, 5], undefined, "south");
    const east = computeBlockInstancePlacement("BED", [3, 2, 5], undefined, "east");
    expect(south.position).toEqual([3.5, 2, 5.5]);
    expect(south.scale).toBe(1);
    expect(east.yaw).not.toBe(south.yaw);
    expect(Math.abs(east.yaw - south.yaw) % (Math.PI / 2)).toBeCloseTo(0, 5);
  });
});
