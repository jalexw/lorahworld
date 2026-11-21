import { describe, expect, test } from "bun:test";
import { PlayerModelShape, rigStyleIds, validBodyTypes } from "@lorahworld/common/player";
import type { Neckline } from "@/game/equipment/torso-wear-styles";
import { LEGWEAR_STYLES, type SkirtStyle } from "@/game/equipment/legwear-styles";
import { getNecklineMaxDepth, necklineDepthAt, NECKLINE_BACK_SHARE } from "./neckline";
import { createSkirtParts } from "./skirt-parts";
import { createPuffSleeveShape, puffSleeveRadius } from "./puff-sleeve-geometry";
import { upperArmRadius } from "./limb-geometry";

describe("necklines", () => {
  const shapes: Neckline["shape"][] = ["scoop", "square", "sweetheart"];

  test.each(shapes)("%s: cut deepest at the front, half as deep at the back, not at all over the shoulders", (shape) => {
    const neckline: Neckline = { shape, depth: 0.12 };
    expect(necklineDepthAt(neckline, 0)).toBeCloseTo(0.12, 2);
    expect(necklineDepthAt(neckline, Math.PI)).toBeCloseTo(0.12 * NECKLINE_BACK_SHARE, 6);
    expect(necklineDepthAt(neckline, Math.PI / 2)).toBeLessThan(0.005);
    expect(necklineDepthAt(neckline, -Math.PI / 2)).toBeLessThan(0.005);
    expect(getNecklineMaxDepth(neckline)).toBeLessThanOrEqual(0.12 + 1e-9);
    // Mirror-symmetric
    expect(necklineDepthAt(neckline, 0.4)).toBeCloseTo(necklineDepthAt(neckline, -0.4), 9);
  });

  test("a sweetheart dips at the middle between curves over the bust; a square is level across the front", () => {
    const sweetheart: Neckline = { shape: "sweetheart", depth: 0.1 };
    expect(necklineDepthAt(sweetheart, 0.35)).toBeLessThan(necklineDepthAt(sweetheart, 0));
    expect(necklineDepthAt(sweetheart, 0.35)).toBeLessThan(necklineDepthAt(sweetheart, 0.75));
    const square: Neckline = { shape: "square", depth: 0.1 };
    expect(necklineDepthAt(square, 0.4)).toBeCloseTo(0.1, 6);
  });
});

describe("tiered skirts", () => {
  const shape = new PlayerModelShape({ rigStyle: "classic", bodyType: "female" });
  const tutu = LEGWEAR_STYLES.tutu as SkirtStyle;

  test("a tiered skirt is a shell per tier, each lower one standing further out", () => {
    const { cloth, profile, reach } = createSkirtParts(shape, "female", 1, tutu);
    expect(cloth.length).toBe(tutu.tiers!.count);
    const plain = createSkirtParts(shape, "female", 1, { ...tutu, tiers: undefined });
    expect(plain.cloth.length).toBe(1);
    const near = profile.hem + 0.01;
    expect(reach(near)).toBeGreaterThan(plain.reach(near) + 0.05);
    // Each tier starts tucked under the one above and reaches lower
    let previousBottom = Infinity;
    for (const part of cloth) {
      let bottom = Infinity;
      for (let i = 1; i < part.skin.rest.length; i += 3) bottom = Math.min(bottom, part.skin.rest[i]!);
      expect(bottom).toBeLessThan(previousBottom);
      previousBottom = bottom;
    }
  });

  test("a dress over a skirt hangs out over it, wherever it is worn", () => {
    for (const rigStyle of rigStyleIds) {
      for (const bodyType of validBodyTypes) {
        const body = new PlayerModelShape({ rigStyle, bodyType });
        const under = createSkirtParts(body, bodyType, 1, tutu);
        const dress: SkirtStyle = { kind: "skirt", hem: 0.9, flare: 0.3 };
        const over = createSkirtParts(body, bodyType, 1, dress, 0.022, { style: tutu, clearance: 0.022 });
        for (let y = under.profile.top - 0.02; y >= Math.max(under.profile.hem, over.profile.hem); y -= 0.01) {
          expect(over.profile.ringAt(y).halfWidth).toBeGreaterThan(under.profile.ringAt(y).halfWidth + under.reach(y));
          expect(over.profile.ringAt(y).front).toBeGreaterThan(under.profile.ringAt(y).front + under.reach(y));
        }
      }
    }
  });
});

describe("puff sleeves", () => {
  test("swell round the shoulder ball and gather into the arm above the elbow", () => {
    for (const rigStyle of rigStyleIds) {
      for (const bodyType of validBodyTypes) {
        const body = new PlayerModelShape({ rigStyle, bodyType });
        const { arms } = body.rig;
        const shoulder = arms.shoulderSphereRadius[bodyType];
        const arm = upperArmRadius(arms.upperArm[bodyType], arms.deltoid[bodyType]);
        const length = Math.hypot(
          body.elbowRight.x - body.shoulderRight.x,
          body.elbowRight.y - body.shoulderRight.y,
          body.elbowRight.z - body.shoulderRight.z,
        );
        const puff = createPuffSleeveShape(length, shoulder, arm);
        const at = (y: number): number => puffSleeveRadius(puff, (y + puff.rise) / (puff.band + puff.rise));
        // The shoulder ball is inside the puff everywhere it reaches
        for (let y = -shoulder + 0.01; y <= Math.min(shoulder, puff.band) - 0.01; y += 0.01) {
          expect(at(y)).toBeGreaterThan(Math.sqrt(shoulder * shoulder - y * y));
        }
        // ...and so is the arm, down to the band
        for (let t = 0.02; t <= 0.45; t += 0.02) {
          expect(at(t * length)).toBeGreaterThan(arm(t));
        }
        expect(puff.radius).toBeGreaterThan(shoulder * 1.3);
      }
    }
  });
});
