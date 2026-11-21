import { describe, expect, test } from "bun:test";
import {
  PlayerModelShape,
  rigStyleIds,
  validBodyTypes,
  type BodyType,
} from "@lorahworld/common/player";
import { LEGWEAR_STYLES, type SkirtStyle } from "@/game/equipment/legwear-styles";
import { TORSO_WEAR_STYLES } from "@/game/equipment/torso-wear-styles";
import { createSkirtParts } from "./skirt-parts";
import { SKIRT_AROUND } from "./skirt-geometry";
import { legChordAngle, ownLegSwing, poseSkirt, type ISkirtLegPose } from "./skirt-pose";
import { createTorsoRings, createTorsoShapeInput, torsoRingAt } from "./torso-profile";

/** Every skirt, and every hem a tunic, robe or dress hangs below the belt. */
const SKIRTS: [string, SkirtStyle][] = [
  ...Object.entries(LEGWEAR_STYLES).flatMap(([id, style]) =>
    style.kind === "skirt" ? [[id, style] as [string, SkirtStyle]] : [],
  ),
  ...Object.entries(TORSO_WEAR_STYLES).flatMap(([id, style]) =>
    style.hem ? [[`${id}'s hem`, style.hem] as [string, SkirtStyle]] : [],
  ),
];

/** Every skirt on every build, at the narrowest and widest body sizes. */
function* everySkirt(): Generator<[string, SkirtStyle, PlayerModelShape, BodyType, number]> {
  for (const rigStyle of rigStyleIds) {
    for (const bodyType of validBodyTypes) {
      const shape = new PlayerModelShape({ rigStyle, bodyType });
      for (const bodyScale of [0.7, 1, 1.3]) {
        for (const [id, style] of SKIRTS) {
          yield [`${id} on a ${rigStyle} ${bodyType} ×${bodyScale}`, style, shape, bodyType, bodyScale];
        }
      }
    }
  }
}

describe("skirts", () => {
  test("there are short, knee-length and long skirts", () => {
    const hems = SKIRTS.map(([, style]) => style.hem);
    expect(Math.min(...hems)).toBeLessThan(1);
    expect(hems.some((hem) => hem >= 1 && hem < 1.3)).toBeTrue();
    expect(Math.max(...hems)).toBeGreaterThan(1.5);
  });

  test("a skirt hangs from the waistband, under the belt and over the shirt's hem", () => {
    for (const [, style, shape, bodyType, bodyScale] of everySkirt()) {
      const { profile } = createSkirtParts(shape, bodyType, bodyScale, style);
      const input = createTorsoShapeInput(shape, bodyType);
      const waistband = input.length * shape.rig.torso.profile[bodyType].waistband;
      expect(profile.top).toBeCloseTo(waistband, 9);
      const body = torsoRingAt(createTorsoRings(input), waistband).halfWidth * bodyScale;
      const skirt = profile.ringAt(waistband).halfWidth;
      expect(skirt - body).toBeGreaterThan(0.008); // the shirt's hem
      expect(skirt - body).toBeLessThan(0.012); // the belt
    }
  });

  test("at rest a skirt clears the legs all the way down to its hem", () => {
    for (const [name, style, shape, bodyType, bodyScale] of everySkirt()) {
      const { profile, thighLength } = createSkirtParts(shape, bodyType, bodyScale, style);
      const { legs } = shape.rig;
      const ripple = style.ripples?.depth ?? 0;
      for (let y = 0; y >= profile.hem; y -= 0.01) {
        const ring = profile.ringAt(y);
        const leg = -y <= thighLength ? legs.thigh.top : Math.max(legs.shin.top, legs.kneeSphereRadius);
        const clearance = ring.halfWidth - ripple - (shape.hipRight.x + leg);
        if (clearance <= 0) {
          throw new Error(`${name}: a thigh pokes out of the side at y=${y.toFixed(2)}`);
        }
        expect(ring.front - ripple).toBeGreaterThan(leg);
        expect(ring.back - ripple).toBeGreaterThan(leg);
      }
    }
  });

  test("its outside faces out and its inside faces the legs", () => {
    for (const [, style, shape, bodyType, bodyScale] of everySkirt()) {
      for (const { geometry } of createSkirtParts(shape, bodyType, bodyScale, style).cloth) {
        const positions = geometry.getAttribute("position");
        const normals = geometry.getAttribute("normal");
        const columns = SKIRT_AROUND + 1;
        const rows = positions.count / columns;
        expect(Number.isInteger(rows)).toBeTrue();
        for (let i = 0; i < positions.count; i++) {
          const outward = positions.getX(i) * normals.getX(i) + positions.getZ(i) * normals.getZ(i);
          const outside = Math.floor(i / columns) >= rows / 2;
          expect(outside ? outward > 0 : outward < 0).toBeTrue();
        }
      }
    }
  });
});

describe("a skirt swung by the legs", () => {
  const thighLength = 0.3;

  test("the chord down a straight leg is the thigh's angle; a bent knee carries the shin back", () => {
    const straight = { thigh: -0.5, knee: 0 };
    expect(legChordAngle(straight, 0.1, thighLength)).toBeCloseTo(-0.5, 9);
    expect(legChordAngle(straight, 0.5, thighLength)).toBeCloseTo(-0.5, 9);
    const bent = { thigh: 0.4, knee: 0.5 };
    expect(legChordAngle(bent, 0.2, thighLength)).toBeCloseTo(0.4, 9);
    expect(legChordAngle(bent, 0.55, thighLength)).toBeGreaterThan(0.4);
    expect(legChordAngle(bent, 0.55, thighLength)).toBeLessThan(0.9);
  });

  test("a leg drags the cloth it swings into, and less of what it swings away from", () => {
    // At the side the cloth goes wherever its leg does
    expect(ownLegSwing(-0.8, 0)).toBe(-0.8);
    expect(ownLegSwing(0.8, 0)).toBe(0.8);
    // Under the front a leg swinging forward pushes it; swinging back it lets go
    expect(ownLegSwing(-0.8, 0.9)).toBe(-0.8);
    expect(ownLegSwing(0.8, 0.9)).toBeCloseTo(0.08, 9);
    // ...and the other way round under the back
    expect(ownLegSwing(0.8, -0.9)).toBe(0.8);
    expect(ownLegSwing(-0.8, -0.9)).toBeCloseTo(-0.08, 9);
  });

  test("standing still, the skirt hangs exactly as built", () => {
    const shape = new PlayerModelShape({ rigStyle: "petite", bodyType: "female" });
    const [cloth] = createSkirtParts(shape, "female", 1, LEGWEAR_STYLES.long_skirt as SkirtStyle).cloth;
    const thigh = createSkirtParts(shape, "female", 1, LEGWEAR_STYLES.long_skirt as SkirtStyle).thighLength;
    if (!cloth) throw new Error("no cloth");
    const positions = new Float32Array(cloth.skin.rest.length);
    const normals = new Float32Array(cloth.skin.rest.length);
    const still: ISkirtLegPose = { left: { thigh: 0, knee: 0 }, right: { thigh: 0, knee: 0 } };
    poseSkirt(cloth.skin, still, thigh, positions, normals);
    for (let i = 0; i < positions.length; i++) {
      expect(positions[i]).toBeCloseTo(cloth.skin.rest[i]!, 6);
      expect(normals[i]).toBeCloseTo(cloth.skin.restNormals[i]!, 6);
    }
  });

  // A walking stride, a sprint (thighs relative to the leaning torso) and a jump's tuck
  const POSES: [string, ISkirtLegPose][] = [
    ["a stride", { left: { thigh: -0.55, knee: 0.1 }, right: { thigh: 0.4, knee: 0.45 } }],
    ["a sprint", { left: { thigh: -1.21, knee: 0.5 }, right: { thigh: 0.29, knee: 0.95 } }],
    ["a tuck", { left: { thigh: -0.65, knee: 0.6 }, right: { thigh: -0.65, knee: 0.6 } }],
  ];

  test("the legs stay inside the skirt as they swing", () => {
    for (const [poseName, pose] of POSES) {
      for (const [rigStyle, bodyType] of rigStyleIds.flatMap((r) => validBodyTypes.map((b) => [r, b] as const))) {
        const shape = new PlayerModelShape({ rigStyle, bodyType });
        for (const [id, style] of SKIRTS) {
          const name = `${id} on a ${rigStyle} ${bodyType}, ${poseName}`;
          const { cloth: tiers, thighLength: thigh } = createSkirtParts(shape, bodyType, 1, style);
          for (const [tierIndex, cloth] of tiers.entries()) {
          const positions = new Float32Array(cloth.skin.rest.length);
          const normals = new Float32Array(cloth.skin.rest.length);
          poseSkirt(cloth.skin, pose, thigh, positions, normals);
          let lowest = Infinity;
          let highest = -Infinity;
          for (let i = 1; i < cloth.skin.rest.length; i += 3) {
            lowest = Math.min(lowest, cloth.skin.rest[i]!);
            highest = Math.max(highest, cloth.skin.rest[i]!);
          }
          const columns = SKIRT_AROUND + 1;
          const outsideFrom = (positions.length / 3 / columns / 2) * columns;
          const { legs } = shape.rig;
          for (const [legX, leg] of [[shape.hipLeft.x, pose.left], [shape.hipRight.x, pose.right]] as const) {
            // Down the swung leg (in its own frame: along it and across its
            // front), the surface it leads with — its front swinging
            // forward, its back swinging back — must stay inside the
            // skirt's outside wherever the skirt reaches that far down it
            for (let s = Math.max(0.05, -highest + 0.03); s <= -lowest - 0.03; s += 0.04) {
              const angle = legChordAngle(leg, s, thigh);
              const along = { y: -Math.cos(angle), z: -Math.sin(angle) };
              const across = { y: -Math.sin(angle), z: Math.cos(angle) };
              const radius = s <= thigh ? legs.thigh.top : legs.shin.top;
              let front = -Infinity;
              let back = Infinity;
              for (let i = outsideFrom; i < positions.length / 3; i++) {
                const x = positions[i * 3]!;
                const y = positions[i * 3 + 1]!;
                const z = positions[i * 3 + 2]!;
                if (Math.abs(x - legX) > radius * 0.6 || Math.abs(y * along.y + z * along.z - s) > 0.04) {
                  continue;
                }
                const reach = y * across.y + z * across.z;
                front = Math.max(front, reach);
                back = Math.min(back, reach);
              }
              if (front === -Infinity) {
                continue;
              }
              const poked = angle < 0 ? front < radius * 0.9 : back > -radius * 0.9;
              if (poked) {
                throw new Error(
                  `${name}: the leg pokes through tier ${tierIndex} ${s.toFixed(2)} down (front ${front.toFixed(3)}, back ${back.toFixed(3)}, leg ${radius})`,
                );
              }
            }
          }
          }
        }
      }
    }
  });
});
