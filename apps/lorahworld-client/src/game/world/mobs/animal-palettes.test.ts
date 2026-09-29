import { describe, expect, test } from "bun:test";
import {
  getDefaultMobVariant,
  getMobTypeDefinition,
  listMobVariants,
  type MobTypeId,
} from "@lorahworld/common/Combat";
import {
  BEAR_PALETTES,
  getBearPalette,
  getRabbitPalette,
  getTurkeyPalette,
  RABBIT_PALETTES,
  resolveMobPalette,
  TURKEY_PALETTES,
} from "./animal-palettes";

const HEX_COLOR = /^#[0-9a-f]{6}$/;

describe("animal palettes", () => {
  test("every variant in the registry has a palette, and nothing else does", () => {
    const palettes: [MobTypeId, Readonly<Record<string, object>>][] = [
      ["rabbit", RABBIT_PALETTES],
      ["bear", BEAR_PALETTES],
      ["turkey", TURKEY_PALETTES],
    ];
    for (const [mob_type_id, byVariant] of palettes) {
      const variantIds = listMobVariants(getMobTypeDefinition(mob_type_id)).map(
        (variant) => variant.variant_id,
      );
      expect(Object.keys(byVariant).sort()).toEqual([...variantIds].sort());
      for (const palette of Object.values(byVariant)) {
        for (const color of Object.values(palette)) {
          expect(color).toMatch(HEX_COLOR);
        }
      }
    }
  });

  test("coats differ between variants", () => {
    const furs = Object.values(RABBIT_PALETTES).map((palette) => palette.fur);
    expect(new Set(furs).size).toBe(furs.length);
    const bearFurs = Object.values(BEAR_PALETTES).map((palette) => palette.fur);
    expect(new Set(bearFurs).size).toBe(bearFurs.length);
    const plumages = Object.values(TURKEY_PALETTES).map((palette) => palette.body);
    expect(new Set(plumages).size).toBe(plumages.length);
  });

  test("a known variant draws its own palette; a missing or unknown one the default", () => {
    const defaultId = getDefaultMobVariant(getMobTypeDefinition("rabbit"))!.variant_id;
    expect(defaultId).toBe("brown");
    expect(resolveMobPalette(RABBIT_PALETTES, "white", "brown")).toBe(RABBIT_PALETTES.white);
    expect(resolveMobPalette(RABBIT_PALETTES, undefined, "brown")).toBe(RABBIT_PALETTES.brown);
    expect(resolveMobPalette(RABBIT_PALETTES, "plaid", "brown")).toBe(RABBIT_PALETTES.brown);
    // Nothing off the prototype passes for a variant
    expect(resolveMobPalette(BEAR_PALETTES, "toString", "brown")).toBe(BEAR_PALETTES.brown);
  });

  test("each model's palette defaults to its type's default variant", () => {
    expect(getRabbitPalette(undefined)).toBe(
      RABBIT_PALETTES[getDefaultMobVariant(getMobTypeDefinition("rabbit"))!.variant_id as "brown"],
    );
    expect(getBearPalette("nonsense")).toBe(
      BEAR_PALETTES[getDefaultMobVariant(getMobTypeDefinition("bear"))!.variant_id as "brown"],
    );
    expect(getRabbitPalette("black")).toBe(RABBIT_PALETTES.black);
    expect(getBearPalette("cinnamon")).toBe(BEAR_PALETTES.cinnamon);
    expect(getTurkeyPalette(undefined)).toBe(
      TURKEY_PALETTES[getDefaultMobVariant(getMobTypeDefinition("turkey"))!.variant_id as "bronze"],
    );
    expect(getTurkeyPalette("slate")).toBe(TURKEY_PALETTES.slate);
  });
});
