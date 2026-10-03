import { describe, expect, test } from "bun:test";
import { PlayerModelShape, rigStyleIds } from "@lorahworld/common/player";
import {
  bareLegRadius,
  createTrouserCuffGeometry,
  trouserLegCover,
  trouserLegRadius,
} from "./trouser-leg";

describe("trouser legs", () => {
  const radii = { top: 0.16, bottom: 0.14 };

  test("a hem covers the thigh first, then the shin", () => {
    expect(trouserLegCover("thigh", 0.62)).toBeCloseTo(0.62, 9);
    expect(trouserLegCover("shin", 0.62)).toBe(0);
    expect(trouserLegCover("thigh", 2)).toBe(1);
    expect(trouserLegCover("shin", 2)).toBe(1);
    expect(trouserLegCover("shin", 1.5)).toBeCloseTo(0.5, 9);
    expect(trouserLegCover("thigh", 0)).toBe(0);
  });

  test("every cut covers the bare shin; a fitted leg narrows to the ankle and a flared one bells out", () => {
    const calf = bareLegRadius("shin", radii);
    const straight = trouserLegRadius("shin", "straight", radii);
    const fitted = trouserLegRadius("shin", "fitted", radii);
    const flared = trouserLegRadius("shin", "flared", radii);
    for (let t = 0; t <= 1; t += 0.05) {
      expect(straight(t)).toBeGreaterThanOrEqual(calf(t) - 0.005);
      expect(fitted(t)).toBeGreaterThan(calf(t));
      expect(flared(t)).toBeGreaterThanOrEqual(calf(t) - 0.02);
    }
    expect(fitted(1)).toBeLessThan(fitted(0.3));
    expect(fitted(1)).toBeLessThan(straight(1));
    expect(flared(1)).toBeGreaterThan(straight(1));
    expect(flared(1)).toBeGreaterThan(flared(0.2) * 1.2);
  });

  test("a flared cuff never reaches across to the other leg", () => {
    for (const rigStyle of rigStyleIds) {
      const shape = new PlayerModelShape({ rigStyle });
      const cuff = trouserLegRadius("shin", "flared", shape.rig.legs.shin)(1);
      expect(cuff).toBeLessThan(Math.abs(shape.ankleRight.x));
    }
  });

  test("shorts end partway down the thigh, standing off it and flaring at the cuff", () => {
    const thigh = bareLegRadius("thigh", radii);
    const geometry = createTrouserCuffGeometry(0.3, trouserLegRadius("thigh", "straight", radii), 0.6);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.y).toBeCloseTo(0.18, 5);
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const r = Math.hypot(positions.getX(i), positions.getZ(i));
      // (the lathe's end caps close on the axis)
      if (r > 1e-3) {
        expect(r).toBeGreaterThan(thigh(y / 0.3));
      }
    }
  });
});
