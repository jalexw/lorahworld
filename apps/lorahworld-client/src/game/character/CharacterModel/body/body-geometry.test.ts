import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { PlayerModelShape, rigStyleIds, validBodyTypes } from "@lorahworld/common/player";
import {
  createTorsoRings,
  createTorsoShapeInput,
  torsoRingAt,
  type TorsoShapeInput,
} from "./torso-profile";
import { createTorsoSectionGeometry } from "./torso-geometry";
import {
  createLimbGeometry,
  createRoundedLimbGeometry,
  ROUNDED_LIMB_END_DEPTH,
  shinRadius,
  thighRadius,
  trouserShinRadius,
  upperArmRadius,
} from "./limb-geometry";

function torsoInput(shape: PlayerModelShape, bodyType: "male" | "female"): TorsoShapeInput {
  return createTorsoShapeInput(shape, bodyType);
}

describe("the lofted torso", () => {
  for (const rigStyle of rigStyleIds) {
    for (const bodyType of validBodyTypes) {
      test(`${rigStyle} ${bodyType}: hips cover the thighs, and the pelvis tucks between them`, () => {
        const shape = new PlayerModelShape({ rigStyle, bodyType });
        const input = torsoInput(shape, bodyType);
        const rings = createTorsoRings(input);
        const widest = Math.max(...rings.map((ring) => ring.halfWidth));
        // At the hips the trousers reach the outside of the thighs, so no
        // thigh bulges out of them...
        expect(torsoRingAt(rings, input.length * 0.12).halfWidth).toBeGreaterThanOrEqual(
          input.hipJointX + input.thighRadius,
        );
        // ...and below the hip joints the seat closes in *between* the
        // thighs rather than rounding out under them (the nappy look)
        expect(rings[0]!.halfWidth).toBeLessThan(input.hipJointX);
        expect(rings[0]!.y).toBeLessThan(0);
        // The top closes round the neck, well inside the shoulders
        expect(rings.at(-1)!.halfWidth).toBeLessThan(widest / 2);
        expect(rings.at(-1)!.y).toBeGreaterThan(input.length);
      });
    }
  }

  test("the female build pinches at the waist and fills out at the bust", () => {
    const shape = new PlayerModelShape({ rigStyle: "petite", bodyType: "female" });
    const input = torsoInput(shape, "female");
    const rings = createTorsoRings(input);
    const waist = torsoRingAt(rings, input.length * 0.44);
    const hips = torsoRingAt(rings, input.length * 0.12);
    const bust = torsoRingAt(rings, input.length * 0.72);
    expect(waist.halfWidth).toBeLessThan(hips.halfWidth);
    expect(waist.halfWidth).toBeLessThan(bust.halfWidth);
    expect(bust.front).toBeGreaterThan(bust.back);
    // The male build has no bust
    const male = createTorsoRings(torsoInput(new PlayerModelShape({ rigStyle: "petite" }), "male"));
    const maleChest = torsoRingAt(male, input.length * 0.72);
    expect(maleChest.front).toBeCloseTo(maleChest.back, 2);
  });

  test("the male build is a broad V: shoulders well past the hips, straight sides, a flat seat", () => {
    for (const rigStyle of rigStyleIds) {
      const male = createTorsoRings(torsoInput(new PlayerModelShape({ rigStyle }), "male"));
      const female = createTorsoRings(torsoInput(new PlayerModelShape({ rigStyle, bodyType: "female" }), "female"));
      const widest = (rings: typeof male): number => Math.max(...rings.map((ring) => ring.halfWidth));
      const hipsOf = (rings: typeof male): number => rings[3]!.halfWidth;
      const waistOf = (rings: typeof male): number => rings[5]!.halfWidth;
      const seatOf = (rings: typeof male): number => rings[1]!.back;
      // Broad shoulders over narrower hips, no waist pinched in between
      expect(widest(male) / hipsOf(male)).toBeGreaterThan(1.1);
      expect(waistOf(male)).toBeGreaterThanOrEqual(hipsOf(male) - 1e-9);
      // ...where the female build pinches in at the waist
      expect(waistOf(female)).toBeLessThan(hipsOf(female));
      expect(seatOf(male)).toBeLessThan(seatOf(female));
      // A long shirt over short hips: the crotch higher and the waistband
      // lower than the female build's
      const maleProfile = new PlayerModelShape({ rigStyle }).rig.torso.profile.male;
      const femaleProfile = new PlayerModelShape({ rigStyle }).rig.torso.profile.female;
      expect(male[0]!.y).toBeGreaterThan(female[0]!.y);
      expect(maleProfile.waistband).toBeLessThan(femaleProfile.waistband);
      // Square shoulders: the torso keeps more of its width rising to the neck
      const slope = (rings: typeof male): number => rings[9]!.halfWidth / rings[8]!.halfWidth;
      expect(slope(male)).toBeGreaterThan(slope(female));
    }
  });

  test("its sections face outward", () => {
    const shape = new PlayerModelShape({ rigStyle: "classic", bodyType: "female" });
    const rings = createTorsoRings(torsoInput(shape, "female"));
    const geometry = createTorsoSectionGeometry(rings, rings[0]!.y, rings.at(-1)!.y, {
      capBottom: true,
      capTop: true,
    });
    const positions = geometry.getAttribute("position");
    const index = geometry.getIndex()!;
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(positions, index.getX(i));
      b.fromBufferAttribute(positions, index.getX(i + 1));
      c.fromBufferAttribute(positions, index.getX(i + 2));
      const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
      const centroid = a.clone().add(b).add(c).divideScalar(3);
      expect(normal.dot(new Vector3(centroid.x, 0, centroid.z))).toBeGreaterThan(-1e-9);
    }
  });
});

describe("lathe-turned limbs", () => {
  const radii = { top: 0.15, bottom: 0.1 };

  test("a calf swells below the knee; trousers hang straight over it and flare at the cuff", () => {
    const calf = shinRadius(radii);
    const trousers = trouserShinRadius(radii);
    expect(calf(0.35)).toBeGreaterThan(calf(0));
    expect(calf(1)).toBeLessThan(calf(0));
    expect(trousers(1)).toBeGreaterThan(trousers(0));
    for (let t = 0; t <= 1; t += 0.1) {
      expect(trousers(t)).toBeGreaterThanOrEqual(calf(t) - 0.005);
    }
  });

  test("a deltoid swells the top of the upper arm, just below the shoulder", () => {
    const smooth = upperArmRadius(radii);
    const defined = upperArmRadius(radii, 0.05);
    expect(defined(0.14) - smooth(0.14)).toBeCloseTo(0.05, 5);
    expect(defined(0.14)).toBeGreaterThan(defined(0));
    expect(defined(0.14)).toBeGreaterThan(defined(0.5));
    // ...and is gone by the elbow
    expect(defined(1) - smooth(1)).toBeLessThan(0.001);
  });

  test("the rig's limb rounds each end off into a dome past its joint", () => {
    const radius = thighRadius(radii);
    const geometry = createRoundedLimbGeometry(0.6, radius);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(-radius(0) * ROUNDED_LIMB_END_DEPTH, 5);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(0.6 + radius(1) * ROUNDED_LIMB_END_DEPTH, 5);
    // No flat disc closes an end: past the joint, the limb narrows smoothly
    const positions = geometry.getAttribute("position");
    let widestPastEnd: number = 0;
    for (let index = 0; index < positions.count; index++) {
      const y: number = positions.getY(index);
      if (y > 0.6 + 1e-6) {
        const fromAxis: number = Math.hypot(positions.getX(index), positions.getZ(index));
        const domeRise: number = (y - 0.6) / (radius(1) * ROUNDED_LIMB_END_DEPTH);
        expect(fromAxis).toBeLessThanOrEqual(radius(1) * Math.sqrt(Math.max(0, 1 - domeRise * domeRise)) + 1e-6);
        widestPastEnd = Math.max(widestPastEnd, fromAxis);
      }
    }
    expect(widestPastEnd).toBeLessThan(radius(1));
    expect(widestPastEnd).toBeGreaterThan(radius(1) * 0.8);
  });

  test("a limb runs from its near joint up to its far one", () => {
    const geometry = createLimbGeometry(0.6, thighRadius(radii));
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.y).toBeCloseTo(0, 5);
    expect(geometry.boundingBox!.max.y).toBeCloseTo(0.6, 5);
    expect(geometry.boundingBox!.max.x).toBeGreaterThan(radii.top - 0.01);
  });
});
