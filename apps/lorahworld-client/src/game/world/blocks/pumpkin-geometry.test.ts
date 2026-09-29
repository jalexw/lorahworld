import { describe, expect, it } from "bun:test";
import { Box3, Color } from "three";
import { BLOCK_SIZE } from "@lorahworld/common/Blocks";
import {
  PUMPKIN_GROOVE_DEPTH,
  PUMPKIN_RADIUS,
  PUMPKIN_RIBS,
  createPumpkinGeometry,
  pumpkinGrooveAt,
} from "./pumpkin-geometry";
import { PUMPKIN_STEM_COLOR } from "./block-colors";

describe("pumpkin geometry", () => {
  const geometry = createPumpkinGeometry();
  const positions = geometry.getAttribute("position");
  const colors = geometry.getAttribute("color");

  it("sits squat on the cell floor, inside its footprint", () => {
    const box = new Box3().setFromBufferAttribute(positions as never);
    expect(box.min.y).toBeCloseTo(0, 6);
    expect(box.max.x).toBeLessThanOrEqual(BLOCK_SIZE / 2);
    expect(box.min.x).toBeGreaterThanOrEqual(-BLOCK_SIZE / 2);
    expect(box.max.z).toBeLessThanOrEqual(BLOCK_SIZE / 2);
    expect(box.min.z).toBeGreaterThanOrEqual(-BLOCK_SIZE / 2);
    // Wider than it is tall (stem aside), and well under a block high
    expect(box.max.x - box.min.x).toBeGreaterThan(box.max.y - 0.14);
    expect(box.max.y).toBeLessThan(0.7);
  });

  it("grooves between its ribs, round the compass", () => {
    expect(pumpkinGrooveAt(0)).toBeCloseTo(1);
    expect(pumpkinGrooveAt(Math.PI / PUMPKIN_RIBS)).toBeCloseTo(0);
    expect(pumpkinGrooveAt((2 * Math.PI) / PUMPKIN_RIBS)).toBeCloseTo(1);
    // The widest point of the body lies on a rib, a groove's sunk in
    let rib_reach = 0;
    let groove_reach = 0;
    for (let i = 0; i < positions.count; i++) {
      const reach = Math.hypot(positions.getX(i), positions.getZ(i));
      const groove = pumpkinGrooveAt(Math.atan2(positions.getZ(i), positions.getX(i)));
      if (groove < 0.05) rib_reach = Math.max(rib_reach, reach);
      if (groove > 0.95) groove_reach = Math.max(groove_reach, reach);
    }
    expect(rib_reach).toBeCloseTo(PUMPKIN_RADIUS, 2);
    expect(groove_reach).toBeLessThan(PUMPKIN_RADIUS * (1 - PUMPKIN_GROOVE_DEPTH / 2));
  });

  it("paints an orange rind and a green stem on top", () => {
    expect(colors).toBeDefined();
    const stem = new Color(PUMPKIN_STEM_COLOR);
    let orange = 0;
    let stem_top = 0;
    for (let i = 0; i < colors.count; i++) {
      const [r, g, b] = [colors.getX(i), colors.getY(i), colors.getZ(i)];
      if (r > g && g > b) orange++;
      if (Math.abs(r - stem.r) < 1e-6 && Math.abs(g - stem.g) < 1e-6) {
        stem_top = Math.max(stem_top, positions.getY(i));
      }
    }
    expect(orange).toBeGreaterThan(colors.count / 2);
    const box = new Box3().setFromBufferAttribute(positions as never);
    expect(stem_top).toBeCloseTo(box.max.y, 6);
  });
});
