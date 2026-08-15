import { describe, expect, test } from "bun:test";
import playerAppearanceDefinitionSchema from "@/lib/PlayerAppearanceDefinition";
import {
  BODY_SCALE_RANGE,
  BODY_TYPE_OPTIONS,
  CHARACTER_HEIGHT_RANGE,
  EYE_SIZE_RANGE,
  EYE_TYPE_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HEAD_SCALE_RANGE,
  SKIN_COLOR_PRESETS,
} from "@/lib/character-appearance-options";
import randomCharacterAppearance, {
  type RandomNumberGenerator,
} from "@/lib/randomCharacterAppearance";

/** A deterministic stand-in for `Math.random` that cycles through `values`. */
function sequence(values: readonly number[]): RandomNumberGenerator {
  let index = 0;
  return (): number => {
    const value: number = values[index % values.length] as number;
    index++;
    return value;
  };
}

describe("randomCharacterAppearance", () => {
  test("always rolls an appearance the shared schema accepts", () => {
    for (let i = 0; i < 200; i++) {
      const appearance = randomCharacterAppearance();
      const parsed = playerAppearanceDefinitionSchema.safeParse(appearance);
      expect(parsed.success).toBe(true);
    }
  });

  test("stays within the editor's slider ranges", () => {
    for (let i = 0; i < 200; i++) {
      const { bodyScale, headScale, eyeSize, height } =
        randomCharacterAppearance();

      expect(bodyScale).toBeGreaterThanOrEqual(BODY_SCALE_RANGE.min);
      expect(bodyScale).toBeLessThanOrEqual(BODY_SCALE_RANGE.max);
      expect(headScale).toBeGreaterThanOrEqual(HEAD_SCALE_RANGE.min);
      expect(headScale).toBeLessThanOrEqual(HEAD_SCALE_RANGE.max);
      expect(eyeSize).toBeGreaterThanOrEqual(EYE_SIZE_RANGE.min);
      expect(eyeSize).toBeLessThanOrEqual(EYE_SIZE_RANGE.max);
      expect(height).toBeGreaterThanOrEqual(CHARACTER_HEIGHT_RANGE.min);
      expect(height).toBeLessThanOrEqual(CHARACTER_HEIGHT_RANGE.max);
    }
  });

  test("snaps slider values onto the slider's steps", () => {
    for (let i = 0; i < 200; i++) {
      const { bodyScale, headScale, eyeSize } = randomCharacterAppearance();

      // A tenth-precision value round-trips through one decimal place
      // unchanged; floating point noise would not.
      expect(bodyScale).toBe(Number(bodyScale?.toFixed(1)));
      expect(headScale).toBe(Number(headScale?.toFixed(1)));
      expect(eyeSize).toBe(Number(eyeSize?.toFixed(1)));
    }
  });

  test("only picks styles the editor can display", () => {
    for (let i = 0; i < 200; i++) {
      const { hairStyle, eyeType, skinColor, bodyType } =
        randomCharacterAppearance();

      expect(HAIR_STYLE_OPTIONS).toContain(hairStyle!);
      expect(EYE_TYPE_OPTIONS).toContain(eyeType!);
      expect(SKIN_COLOR_PRESETS).toContain(skinColor!);
      expect(BODY_TYPE_OPTIONS).toContain(bodyType!);
    }
  });

  test("rolls the lowest option of everything when the generator returns 0", () => {
    const appearance = randomCharacterAppearance(sequence([0]));

    expect(appearance.bodyScale).toBe(BODY_SCALE_RANGE.min);
    expect(appearance.headScale).toBe(HEAD_SCALE_RANGE.min);
    expect(appearance.eyeSize).toBe(EYE_SIZE_RANGE.min);
    expect(appearance.height).toBe(CHARACTER_HEIGHT_RANGE.min);
    expect(appearance.bodyType).toBe(BODY_TYPE_OPTIONS[0]!);
    expect(appearance.hairStyle).toBe(HAIR_STYLE_OPTIONS[0]!);
    expect(appearance.hasGlasses).toBe(true);
  });

  test("stays in range when the generator returns its maximum", () => {
    // `Math.random` never returns 1, but a value just under it should still
    // land on the top of every slider and the last of every option list.
    const appearance = randomCharacterAppearance(sequence([0.9999999]));

    expect(appearance.bodyScale).toBe(BODY_SCALE_RANGE.max);
    expect(appearance.headScale).toBe(HEAD_SCALE_RANGE.max);
    expect(appearance.eyeSize).toBe(EYE_SIZE_RANGE.max);
    expect(appearance.height).toBe(CHARACTER_HEIGHT_RANGE.max);
    expect(appearance.bodyType).toBe(
      BODY_TYPE_OPTIONS[BODY_TYPE_OPTIONS.length - 1]!,
    );
    expect(appearance.hairStyle).toBe(
      HAIR_STYLE_OPTIONS[HAIR_STYLE_OPTIONS.length - 1]!,
    );
    expect(appearance.hasGlasses).toBe(false);
    expect(playerAppearanceDefinitionSchema.safeParse(appearance).success).toBe(
      true,
    );
  });

  test("produces more than one character", () => {
    const rolled = new Set<string>();
    for (let i = 0; i < 50; i++) {
      rolled.add(JSON.stringify(randomCharacterAppearance()));
    }

    expect(rolled.size).toBeGreaterThan(1);
  });
});
