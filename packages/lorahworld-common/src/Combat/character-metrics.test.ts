import { describe, expect, test } from "bun:test";
import {
  getSpellCastHeight,
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "./character-metrics";
import {
  SPELL_CAST_HEIGHT,
  PLAYER_HITBOX_RADIUS,
  PLAYER_HITBOX_CENTER_HEIGHT,
} from "./combat-constants";

describe("character combat metrics", () => {
  test("an appearance without a height resolves to the base measurements", () => {
    for (const appearance of [undefined, null, {}]) {
      expect(getSpellCastHeight(appearance)).toBe(SPELL_CAST_HEIGHT);
      expect(getPlayerHitboxRadius(appearance)).toBe(PLAYER_HITBOX_RADIUS);
      expect(getPlayerHitboxCenterHeight(appearance)).toBe(
        PLAYER_HITBOX_CENTER_HEIGHT,
      );
    }
  });

  test("all measurements scale together with the appearance's height", () => {
    for (const height of [0.8, 0.95, 1.2]) {
      const appearance = { height };
      expect(getSpellCastHeight(appearance)).toBeCloseTo(
        SPELL_CAST_HEIGHT * height,
      );
      expect(getPlayerHitboxRadius(appearance)).toBeCloseTo(
        PLAYER_HITBOX_RADIUS * height,
      );
      expect(getPlayerHitboxCenterHeight(appearance)).toBeCloseTo(
        PLAYER_HITBOX_CENTER_HEIGHT * height,
      );
    }
  });

  test("out-of-bounds heights are clamped, not amplified", () => {
    // A corrupt appearance cannot shrink a hitbox to nothing or launch casts
    // from the stratosphere.
    expect(getPlayerHitboxRadius({ height: 0 })).toBeGreaterThan(0);
    expect(getSpellCastHeight({ height: 1000 })).toBeLessThan(
      SPELL_CAST_HEIGHT * 2,
    );
  });
});
