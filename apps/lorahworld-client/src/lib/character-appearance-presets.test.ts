import { describe, expect, test } from "bun:test";
import playerAppearanceDefinitionSchema from "@/lib/PlayerAppearanceDefinition";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { EVIL_WIZARD_APPEARANCE, GOBLIN_APPEARANCE } from "@lorahworld/common/Combat";
import {
  BODY_SCALE_RANGE,
  CHARACTER_HEIGHT_RANGE,
  BLUSH_SLIDER,
  CHEEKBONES_SLIDER,
  CHIN_STYLE_OPTIONS,
  EAR_STYLE_OPTIONS,
  FRECKLES_SLIDER,
  EYE_SPACING_SLIDER,
  MOUTH_STYLE_OPTIONS,
  NOSE_SIZE_SLIDER,
  NOSE_STYLE_OPTIONS,
  SMILE_SLIDER,
  EYE_COLOR_PRESETS,
  EYE_SIZE_RANGE,
  HAIR_COLOR_PRESETS,
  HEAD_SCALE_RANGE,
  PANTS_COLOR_PRESETS,
  SHIRT_COLOR_PRESETS,
  SHOE_COLOR_PRESETS,
  SKIN_COLOR_PRESETS,
} from "@/lib/character-appearance-options";
import CHARACTER_APPEARANCE_PRESETS, {
  type CharacterAppearancePreset,
} from "@/lib/character-appearance-presets";

describe("character appearance presets", () => {
  test("offers Alex and Lorah", () => {
    expect(CHARACTER_APPEARANCE_PRESETS.map((preset) => preset.name)).toEqual([
      "Alex",
      "Lorah",
    ]);
  });

  test("has unique ids and names", () => {
    const ids = new Set(CHARACTER_APPEARANCE_PRESETS.map((preset) => preset.id));
    const names = new Set(
      CHARACTER_APPEARANCE_PRESETS.map((preset) => preset.name),
    );
    expect(ids.size).toBe(CHARACTER_APPEARANCE_PRESETS.length);
    expect(names.size).toBe(CHARACTER_APPEARANCE_PRESETS.length);
  });

  test.each(CHARACTER_APPEARANCE_PRESETS.map((preset) => [preset.id, preset]))(
    "%s: is a complete appearance the shared schema accepts",
    (_id: string, preset: CharacterAppearancePreset) => {
      const parsed = playerAppearanceDefinitionSchema.safeParse(preset.appearance);
      expect(parsed.success).toBe(true);

      // Every setting the editor exposes is spelled out, so choosing the
      // preset overrides all of the current settings rather than leaving
      // some of the previous character behind.
      const { appearance } = preset;
      expect(appearance.skinColor).toBeDefined();
      expect(appearance.bodyType).toBeDefined();
      expect(appearance.rigStyle).toBeDefined();
      expect(appearance.bodyScale).toBeDefined();
      expect(appearance.headScale).toBeDefined();
      expect(appearance.height).toBeDefined();
      expect(appearance.eyeColor).toBeDefined();
      expect(appearance.eyeSize).toBeDefined();
      expect(appearance.eyeType).toBeDefined();
      expect(appearance.hairColor).toBeDefined();
      expect(appearance.hairStyle).toBeDefined();
      expect(appearance.shirtColor).toBeDefined();
      expect(appearance.pantsColor).toBeDefined();
      expect(appearance.shoeColor).toBeDefined();
      expect(appearance.hasGlasses).toBeDefined();
      expect(appearance.cheekbones).toBeDefined();
      expect(appearance.eyeSpacing).toBeDefined();
      expect(appearance.mouthStyle).toBeDefined();
      expect(appearance.smile).toBeDefined();
      expect(appearance.noseStyle).toBeDefined();
      expect(appearance.noseSize).toBeDefined();
      expect(appearance.chinStyle).toBeDefined();
      expect(appearance.earStyle).toBeDefined();
      expect(appearance.blush).toBeDefined();
      expect(appearance.freckles).toBeDefined();
    },
  );

  test.each(CHARACTER_APPEARANCE_PRESETS.map((preset) => [preset.id, preset]))(
    "%s: only uses values the editor's own controls offer",
    (_id: string, { appearance }: CharacterAppearancePreset) => {
      expect(SKIN_COLOR_PRESETS).toContain(appearance.skinColor!);
      expect(EYE_COLOR_PRESETS).toContain(appearance.eyeColor!);
      expect(HAIR_COLOR_PRESETS).toContain(appearance.hairColor!);
      expect(SHIRT_COLOR_PRESETS).toContain(appearance.shirtColor!);
      expect(PANTS_COLOR_PRESETS).toContain(appearance.pantsColor!);
      expect(SHOE_COLOR_PRESETS).toContain(appearance.shoeColor!);

      expect(appearance.bodyScale!).toBeGreaterThanOrEqual(BODY_SCALE_RANGE.min);
      expect(appearance.bodyScale!).toBeLessThanOrEqual(BODY_SCALE_RANGE.max);
      expect(appearance.headScale!).toBeGreaterThanOrEqual(HEAD_SCALE_RANGE.min);
      expect(appearance.headScale!).toBeLessThanOrEqual(HEAD_SCALE_RANGE.max);
      expect(appearance.eyeSize!).toBeGreaterThanOrEqual(EYE_SIZE_RANGE.min);
      expect(appearance.eyeSize!).toBeLessThanOrEqual(EYE_SIZE_RANGE.max);
      expect(appearance.height!).toBeGreaterThanOrEqual(
        CHARACTER_HEIGHT_RANGE.min,
      );
      expect(appearance.height!).toBeLessThanOrEqual(CHARACTER_HEIGHT_RANGE.max);

      expect(MOUTH_STYLE_OPTIONS).toContain(appearance.mouthStyle!);
      expect(NOSE_STYLE_OPTIONS).toContain(appearance.noseStyle!);
      expect(CHIN_STYLE_OPTIONS).toContain(appearance.chinStyle!);
      expect(EAR_STYLE_OPTIONS).toContain(appearance.earStyle!);
      for (const [value, slider] of [
        [appearance.cheekbones!, CHEEKBONES_SLIDER],
        [appearance.eyeSpacing!, EYE_SPACING_SLIDER],
        [appearance.smile!, SMILE_SLIDER],
        [appearance.noseSize!, NOSE_SIZE_SLIDER],
        [appearance.blush!, BLUSH_SLIDER],
        [appearance.freckles!, FRECKLES_SLIDER],
      ] as const) {
        expect(value).toBeGreaterThanOrEqual(slider.min);
        expect(value).toBeLessThanOrEqual(slider.max);
      }
    },
  );

  test("Alex is a brown-eyed boy with a comb over", () => {
    const [alex] = CHARACTER_APPEARANCE_PRESETS;
    expect(alex?.appearance.bodyType).toBe("male");
    expect(alex?.appearance.hairStyle).toBe("combover");
    expect(alex?.appearance.eyeColor).toBe("#6b4423");
  });

  test("Lorah is a petite blue-eyed girl with lashes, freckles, rosy cheeks and long side-swept blonde hair", () => {
    const lorah = CHARACTER_APPEARANCE_PRESETS[1]?.appearance;
    expect(lorah?.bodyType).toBe("female");
    expect(lorah?.rigStyle).toBe("petite");
    expect(lorah?.hairStyle).toBe("long_swept");
    expect(lorah?.eyeType).toBe("lashes");
    expect(lorah?.eyeColor).toBe("#3b82f6");
    expect(lorah?.freckles).toBeGreaterThan(0.5);
    expect(lorah?.blush).toBe(1);
  });

  test("Lorah is the default look every new character starts from", () => {
    expect(CHARACTER_APPEARANCE_PRESETS[1]?.appearance).toEqual(DefaultCharacterAppearance);
  });
});

describe("player face sliders", () => {
  test("stop short of the villains' sculpted cheekbones and big noses", () => {
    for (const villain of [GOBLIN_APPEARANCE, EVIL_WIZARD_APPEARANCE]) {
      expect(villain.cheekbones).toBeGreaterThan(CHEEKBONES_SLIDER.max);
      expect(villain.noseSize).toBeGreaterThan(NOSE_SIZE_SLIDER.max);
    }
  });
});
