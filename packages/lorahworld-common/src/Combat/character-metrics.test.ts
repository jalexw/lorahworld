import { describe, expect, test } from "bun:test";
import {
  getSpellCastHeight,
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "./character-metrics";
import { PETITE_RIG, createPlayerModelShape } from "@/player";

// The classic rig's measurements: the chest sits two thirds up the torso
// (0.82 + 0.844 * 2/3), the hitbox spans the ankles (0.2) to the neck
// (1.664). They are derived, but pinned here so a retune of the classic rig
// is a deliberate change.
const CLASSIC_CAST_HEIGHT = 0.82 + (0.844 * 2) / 3;
const CLASSIC_HITBOX_RADIUS = 0.732;
const CLASSIC_HITBOX_CENTER = 0.932;

describe("character combat metrics", () => {
  test("an appearance without a height or rig style resolves to the classic rig", () => {
    for (const appearance of [undefined, null, {}]) {
      expect(getSpellCastHeight(appearance)).toBeCloseTo(CLASSIC_CAST_HEIGHT);
      expect(getPlayerHitboxRadius(appearance)).toBeCloseTo(CLASSIC_HITBOX_RADIUS);
      expect(getPlayerHitboxCenterHeight(appearance)).toBeCloseTo(
        CLASSIC_HITBOX_CENTER,
      );
    }
  });

  test("all measurements scale together with the appearance's height", () => {
    for (const height of [0.8, 0.95, 1.2]) {
      const appearance = { height };
      expect(getSpellCastHeight(appearance)).toBeCloseTo(
        CLASSIC_CAST_HEIGHT * height,
      );
      expect(getPlayerHitboxRadius(appearance)).toBeCloseTo(
        CLASSIC_HITBOX_RADIUS * height,
      );
      expect(getPlayerHitboxCenterHeight(appearance)).toBeCloseTo(
        CLASSIC_HITBOX_CENTER * height,
      );
    }
  });

  test("out-of-bounds heights are clamped, not amplified", () => {
    // A corrupt appearance cannot shrink a hitbox to nothing or launch casts
    // from the stratosphere.
    expect(getPlayerHitboxRadius({ height: 0 })).toBeGreaterThan(0);
    expect(getSpellCastHeight({ height: 1000 })).toBeLessThan(
      CLASSIC_CAST_HEIGHT * 2,
    );
  });

  test("a petite character casts from its own, lower chest", () => {
    const petite = { rigStyle: "petite" };
    const shape = createPlayerModelShape(petite);
    expect(shape.rig).toBe(PETITE_RIG);
    expect(getSpellCastHeight(petite)).toBeCloseTo(shape.chest.y);
    expect(getSpellCastHeight(petite)).toBeLessThan(CLASSIC_CAST_HEIGHT);
    // ...and is a smaller target, sized to its shorter body
    expect(getPlayerHitboxRadius(petite)).toBeLessThan(CLASSIC_HITBOX_RADIUS);
    expect(getPlayerHitboxCenterHeight(petite)).toBeCloseTo(
      (shape.ankleLeft.y + shape.torsoTop.y) / 2,
    );
  });

  test("an unknown rig style falls back to the classic rig", () => {
    expect(getSpellCastHeight({ rigStyle: "giant" })).toBeCloseTo(
      CLASSIC_CAST_HEIGHT,
    );
  });
});
