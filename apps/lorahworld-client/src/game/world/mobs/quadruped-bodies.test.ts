import { describe, expect, test } from "bun:test";
import {
  CAMEL_BODY,
  MOUNTAIN_GOAT_BODY,
  SHEEP_BODY,
  SHEEP_SHORN_BODY,
  ellipsoidLevel,
  ellipsoidUndersideAt,
  layQuadrupedLegs,
  type IQuadrupedBody,
} from "./quadruped-bodies";
import { QUADRUPED_GAITS } from "./quadruped-gait";

const BODIES: [string, IQuadrupedBody][] = [
  ["sheep", SHEEP_BODY],
  ["shorn sheep", SHEEP_SHORN_BODY],
  ["mountain goat", MOUNTAIN_GOAT_BODY],
  ["camel", CAMEL_BODY],
];

/** How far above the body's underside a hip must sit, so the join never shows a seam. */
const MIN_HIP_SINK = 0.06;

describe("quadruped bodies", () => {
  for (const [name, body] of BODIES) {
    test(`the ${name}'s hips are sunk into its body`, () => {
      for (const leg of layQuadrupedLegs(body, "trot")) {
        const underside = ellipsoidUndersideAt(body.torso, leg.x, leg.z);
        expect(underside).not.toBeNull();
        expect(body.hipHeight - underside!).toBeGreaterThanOrEqual(MIN_HIP_SINK);
        expect(ellipsoidLevel(body.torso, [leg.x, body.hipHeight, leg.z])).toBeLessThan(1);
      }
    });

    test(`the top of each of the ${name}'s legs is hidden inside its body`, () => {
      for (const leg of layQuadrupedLegs(body, "trot")) {
        for (let step = 0; step < 16; step++) {
          const angle = (step / 16) * Math.PI * 2;
          const rim: [number, number, number] = [
            leg.x + Math.cos(angle) * body.legTopRadius,
            body.hipHeight,
            leg.z + Math.sin(angle) * body.legTopRadius,
          ];
          expect(ellipsoidLevel(body.torso, rim)).toBeLessThan(1);
        }
      }
    });

    test(`the ${name}'s legs stand under its body and swing modestly`, () => {
      const [a, , c] = body.torso.semiAxes;
      expect(body.legSpread[0]).toBeLessThan(a);
      expect(body.legSpread[1]).toBeLessThan(c);
      expect(body.legSwing).toBeGreaterThan(0);
      expect(body.legSwing).toBeLessThan(Math.PI / 4);
    });
  }

  test("legs are laid out mirror-symmetric, front and back, in every gait", () => {
    for (const gait of QUADRUPED_GAITS) {
      const legs = layQuadrupedLegs(CAMEL_BODY, gait);
      expect(legs).toHaveLength(4);
      expect(legs.map((leg) => leg.x).sort()).toEqual([-0.17, -0.17, 0.17, 0.17]);
      expect(legs.map((leg) => leg.z).sort()).toEqual([-0.38, -0.38, 0.38, 0.38]);
    }
  });

  test("an ellipsoid's underside and level", () => {
    const ellipsoid = { center: [0, 2, 1], semiAxes: [1, 0.5, 2] } as const;
    expect(ellipsoidUndersideAt(ellipsoid, 0, 1)).toBeCloseTo(1.5);
    // Halfway out along x: the underside has risen toward the middle
    expect(ellipsoidUndersideAt(ellipsoid, 0.6, 1)).toBeCloseTo(2 - 0.5 * 0.8);
    expect(ellipsoidUndersideAt(ellipsoid, 1.1, 1)).toBeNull();
    expect(ellipsoidLevel(ellipsoid, [0, 2, 1])).toBe(0);
    expect(ellipsoidLevel(ellipsoid, [0, 2.5, 1])).toBeCloseTo(1);
    expect(ellipsoidLevel(ellipsoid, [0, 2, 3.5])).toBeGreaterThan(1);
  });
});
