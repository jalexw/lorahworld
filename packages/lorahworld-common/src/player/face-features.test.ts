import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  BLUSH_RANGE,
  CHEEKBONES_RANGE,
  DEFAULT_EAR_STYLE,
  FRECKLES_RANGE,
  resolveFaceFeatures,
} from "./face-features";
import { createPlayerAppearanceDefinitionSchema } from "./player-appearance-definition";
import { DefaultCharacterAppearance } from "./DefaultCharacterAppearance";
import { GOBLIN_APPEARANCE } from "../Combat/goblin-appearance";
import { EVIL_WIZARD_APPEARANCE } from "../Combat/evil-wizard-appearance";

describe("face features", () => {
  test("a character saved before a setting existed gets its default", () => {
    const face = resolveFaceFeatures({ version: 1 } as { cheekbones?: number });
    expect(face.blush).toBe(BLUSH_RANGE.default);
    expect(face.cheekbones).toBe(CHEEKBONES_RANGE.default);
    expect(resolveFaceFeatures(null).blush).toBe(BLUSH_RANGE.default);
    expect(resolveFaceFeatures(null).freckles).toBe(FRECKLES_RANGE.default);
  });

  test("freckles are off unless asked for, and clamped to their range", () => {
    expect(FRECKLES_RANGE.default).toBe(0);
    expect(resolveFaceFeatures({ freckles: 0.7 }).freckles).toBe(0.7);
    expect(resolveFaceFeatures({ freckles: 3 }).freckles).toBe(FRECKLES_RANGE.max);
    expect(resolveFaceFeatures({ freckles: -2 }).freckles).toBe(FRECKLES_RANGE.min);
    const schema = createPlayerAppearanceDefinitionSchema(z);
    expect(schema.parse({ version: 1, freckles: 0.4 }).freckles).toBe(0.4);
    expect(schema.safeParse({ version: 1, freckles: 1.2 }).success).toBe(false);
  });

  test("the default face is soft and rosy-cheeked", () => {
    const face = resolveFaceFeatures(DefaultCharacterAppearance);
    expect(face.cheekbones).toBeLessThan(0.5);
    expect(face.blush).toBeGreaterThan(0);
  });

  test("blush is clamped to its range", () => {
    expect(resolveFaceFeatures({ blush: 2 }).blush).toBe(BLUSH_RANGE.max);
    expect(resolveFaceFeatures({ blush: -1 }).blush).toBe(BLUSH_RANGE.min);
    expect(resolveFaceFeatures({ blush: Number.NaN }).blush).toBe(BLUSH_RANGE.default);
    expect(resolveFaceFeatures({ blush: 0.25 }).blush).toBe(0.25);
  });

  test("the appearance schema accepts a blush in range and refuses one outside it", () => {
    const schema = createPlayerAppearanceDefinitionSchema(z);
    expect(schema.parse({ version: 1, blush: 0.8 }).blush).toBe(0.8);
    expect(schema.safeParse({ version: 1, blush: 1.5 }).success).toBe(false);
    expect(schema.parse({ version: 1 }).blush).toBeUndefined();
  });

  test("ears are round unless another style is asked for", () => {
    expect(DEFAULT_EAR_STYLE).toBe("round");
    expect(resolveFaceFeatures(null).earStyle).toBe("round");
    expect(resolveFaceFeatures({ earStyle: "elf" }).earStyle).toBe("elf");
    expect(resolveFaceFeatures({ earStyle: "antenna" }).earStyle).toBe("round");
    const schema = createPlayerAppearanceDefinitionSchema(z);
    expect(schema.parse({ version: 1, earStyle: "pointed" }).earStyle).toBe("pointed");
    expect(schema.safeParse({ version: 1, earStyle: "antenna" }).success).toBe(false);
  });

  test("goblins have long pointed ears", () => {
    expect(resolveFaceFeatures(GOBLIN_APPEARANCE).earStyle).toBe("elf");
  });

  test("monsters do not blush", () => {
    expect(resolveFaceFeatures(GOBLIN_APPEARANCE).blush).toBe(0);
    expect(resolveFaceFeatures(EVIL_WIZARD_APPEARANCE).blush).toBe(0);
  });
});
