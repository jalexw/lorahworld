import { describe, expect, test } from "bun:test";
import { Box3, Color } from "three";
import {
  TURKEY_TAIL_FEATHERS,
  TURKEY_TAIL_FEATHER_LENGTH,
  TURKEY_TAIL_SPREAD,
  createTurkeyTailFanGeometry,
  turkeyTailFeatherAngles,
} from "./turkey-tail";
import { TURKEY_PALETTES } from "./animal-palettes";

describe("turkey tail fan", () => {
  test("spreads its feathers evenly and symmetrically about upright", () => {
    const angles = turkeyTailFeatherAngles();
    expect(angles).toHaveLength(TURKEY_TAIL_FEATHERS);
    expect(angles[0]).toBeCloseTo(-TURKEY_TAIL_SPREAD);
    expect(angles[angles.length - 1]).toBeCloseTo(TURKEY_TAIL_SPREAD);
    // An odd count stands one feather straight up the middle
    expect(angles[(TURKEY_TAIL_FEATHERS - 1) / 2]).toBeCloseTo(0);
  });

  test("fans out above its pivot as a flat half-wheel, banded and tipped", () => {
    const palette = TURKEY_PALETTES.bronze;
    const geometry = createTurkeyTailFanGeometry(palette);
    const box = new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
    // The outer feathers lean past horizontal only a little: nothing dips far below the pivot
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeCloseTo(TURKEY_TAIL_FEATHER_LENGTH, 2);
    expect(box.max.x).toBeCloseTo(-box.min.x, 6);
    expect(box.max.z - box.min.z).toBeLessThan(0.05);
    // Every section's colour is on it, the tips the furthest out
    const colors = geometry.getAttribute("color");
    const positions = geometry.getAttribute("position");
    const seen = new Set<string>();
    let tip_reach = 0;
    const tip = new Color(palette.tailTip);
    for (let i = 0; i < colors.count; i++) {
      const [r, g, b] = [colors.getX(i), colors.getY(i), colors.getZ(i)];
      seen.add(new Color(r, g, b).getHexString());
      if (Math.abs(r - tip.r) < 1e-6 && Math.abs(g - tip.g) < 1e-6 && Math.abs(b - tip.b) < 1e-6) {
        tip_reach = Math.max(tip_reach, Math.hypot(positions.getX(i), positions.getY(i)));
      }
    }
    expect(seen.size).toBe(3);
    expect(tip_reach).toBeGreaterThan(TURKEY_TAIL_FEATHER_LENGTH * 0.99);
  });
});
