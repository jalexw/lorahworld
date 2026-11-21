import { describe, expect, test } from "bun:test";
import { listWearableItemTypes } from "@lorahworld/common/Equipment";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  DEFAULT_LEGWEAR_STYLE,
  LEGWEAR_STYLES,
  getHemDepthBelowHips,
  getLegwearStyle,
  resolveWornLegwear,
  type LegwearStyle,
} from "./legwear-styles";

describe("legwear styles", () => {
  test("every legs wearable has a cut, and only legs wearables do", () => {
    const legs = listWearableItemTypes("legs").map((item) => item.item_type_id);
    expect(legs.length).toBeGreaterThanOrEqual(7);
    for (const id of legs) {
      expect(LEGWEAR_STYLES[id]).toBeDefined();
    }
    for (const id of Object.keys(LEGWEAR_STYLES) as ItemTypeId[]) {
      expect(legs).toContain(id);
    }
  });

  test("there are trousers of several cuts and lengths, and skirts of several lengths", () => {
    const styles = Object.values(LEGWEAR_STYLES);
    const trousers = styles.filter((style) => style.kind === "trousers");
    const skirts = styles.filter((style) => style.kind === "skirt");
    expect(new Set(trousers.map((style) => style.fit)).size).toBe(3);
    expect(trousers.some((style) => style.hem < 1)).toBeTrue(); // shorts
    expect(skirts.length).toBeGreaterThanOrEqual(3);
    expect(new Set(skirts.map((style) => style.hem)).size).toBe(skirts.length);
    for (const style of styles) {
      expect(style.hem).toBeGreaterThan(0);
      expect(style.hem).toBeLessThanOrEqual(2);
    }
  });

  test("the tutu stands out in short tiers; printed skirts carry their print", () => {
    const tutu = LEGWEAR_STYLES.tutu;
    expect(tutu.kind).toBe("skirt");
    if (tutu.kind === "skirt") {
      expect(tutu.hem).toBeLessThan(0.5);
      expect(tutu.flare).toBeGreaterThan(1);
      expect(tutu.tiers?.count).toBeGreaterThan(1);
    }
    expect(resolveWornLegwear({ item_type_id: "polka_dot_skirt" }).skirt?.pattern?.pattern_id).toBe("polka_dots");
    expect(resolveWornLegwear({ item_type_id: "tutu", color: "#ff00ff" }).skirt?.pattern).toBeNull();
  });

  test("the cloth pants are full-length straight trousers, and so is anything unlisted", () => {
    expect(getLegwearStyle("cloth_pants")).toEqual(DEFAULT_LEGWEAR_STYLE);
    expect(DEFAULT_LEGWEAR_STYLE).toEqual({ kind: "trousers", fit: "straight", hem: 2 });
    expect(getLegwearStyle("tree_stick")).toBe(DEFAULT_LEGWEAR_STYLE);
  });

  test("a hem is measured down the thigh, then the shin", () => {
    expect(getHemDepthBelowHips(0.5, 0.3, 0.4)).toBeCloseTo(0.15, 9);
    expect(getHemDepthBelowHips(1, 0.3, 0.4)).toBeCloseTo(0.3, 9);
    expect(getHemDepthBelowHips(1.5, 0.3, 0.4)).toBeCloseTo(0.5, 9);
    expect(getHemDepthBelowHips(2, 0.3, 0.4)).toBeCloseTo(0.7, 9);
    expect(getHemDepthBelowHips(5, 0.3, 0.4)).toBeCloseTo(0.7, 9);
  });

  test("trousers dress the legs and a skirt hangs from the torso, in the worn dye", () => {
    expect(resolveWornLegwear(null)).toEqual({ trousers: null, skirt: null });
    expect(resolveWornLegwear({ item_type_id: "cloth_shorts", color: "#123456" })).toEqual({
      trousers: { color: "#123456", fit: "straight", hem: 0.62, plated: false },
      skirt: null,
    });
    const skirt = resolveWornLegwear({ item_type_id: "long_skirt", color: "#abcdef" });
    expect(skirt.trousers).toBeNull();
    expect(skirt.skirt?.color).toBe("#abcdef");
    expect(skirt.skirt?.style as LegwearStyle | undefined).toBe(LEGWEAR_STYLES.long_skirt);
    // Leather takes no dye
    expect(resolveWornLegwear({ item_type_id: "leather_trousers", color: "#ffffff" }).trousers?.color).toBe(
      "#5a3d22",
    );
  });
});
