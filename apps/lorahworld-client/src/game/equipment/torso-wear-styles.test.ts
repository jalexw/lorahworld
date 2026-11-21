import { describe, expect, test } from "bun:test";
import { listWearableItemTypes } from "@lorahworld/common/Equipment";
import {
  DEFAULT_TORSO_WEAR_STYLE,
  resolveWornTorso,
  TORSO_WEAR_STYLES,
} from "./torso-wear-styles";
import { FOOTWEAR_STYLES, resolveWornFootwear } from "./footwear-styles";
import { getHemDepthBelowHips } from "./legwear-styles";

describe("torso wear styles", () => {
  test("cuts every torso wearable", () => {
    for (const definition of listWearableItemTypes("torso")) {
      expect(TORSO_WEAR_STYLES[definition.item_type_id]).toBeDefined();
    }
  });

  test("the shirt is plain; the tunics and robe hang below the belt, the robe nearly to the ground", () => {
    expect(TORSO_WEAR_STYLES.cloth_shirt).toBe(DEFAULT_TORSO_WEAR_STYLE);
    const thigh: number = 0.3;
    const shin: number = 0.3;
    const depth = (id: "leather_tunic" | "cloth_tunic" | "wizard_robe"): number =>
      getHemDepthBelowHips(TORSO_WEAR_STYLES[id].hem!.hem, thigh, shin);
    expect(depth("leather_tunic")).toBeLessThan(depth("cloth_tunic"));
    expect(depth("cloth_tunic")).toBeLessThan(thigh);
    expect(depth("wizard_robe")).toBeGreaterThan(thigh + shin * 0.8);
    expect(TORSO_WEAR_STYLES.wizard_robe.sleeves).toBe("long");
  });

  test("the cuirass is plate with pauldrons", () => {
    expect(TORSO_WEAR_STYLES.iron_cuirass.plate?.pauldrons).toBe(true);
    expect(TORSO_WEAR_STYLES.iron_cuirass.hem).toBeUndefined();
  });

  test("a worn piece resolves to its dye and cut; nothing worn is bare", () => {
    expect(resolveWornTorso(null)).toBeNull();
    const robe = resolveWornTorso({ item_type_id: "wizard_robe", color: "#123456" });
    expect(robe?.color).toBe("#123456");
    expect(robe?.style).toBe(TORSO_WEAR_STYLES.wizard_robe);
    // Untintable plate keeps its own colour whatever dye it carries
    expect(resolveWornTorso({ item_type_id: "iron_cuirass", color: "#ff0000" })?.color).not.toBe("#ff0000");
  });
});

describe("dresses and blouses", () => {
  const DRESSES = [
    "sundress",
    "strawberry_sundress",
    "gingham_dress",
    "floral_tea_dress",
    "party_dress",
    "ball_gown",
    "starlight_gown",
  ] as const;

  test("a dress is one piece with a skirt below its bodice, cut to a neckline", () => {
    for (const id of DRESSES) {
      const style = TORSO_WEAR_STYLES[id];
      expect(style.dress).toBe(true);
      expect(style.hem).toBeDefined();
      expect(style.neckline?.depth).toBeGreaterThan(0.05);
      expect(style.neckline?.depth).toBeLessThan(0.2);
    }
    // ...the plain tops are not dresses
    expect(TORSO_WEAR_STYLES.puff_sleeve_blouse.dress).toBeUndefined();
    expect(TORSO_WEAR_STYLES.cloth_tunic.dress).toBeUndefined();
  });

  test("sleeves of every kind: none, short, puffed and long", () => {
    const sleeves = new Set(Object.values(TORSO_WEAR_STYLES).map((style) => style.sleeves));
    expect([...sleeves].sort()).toEqual(["long", "none", "puff", "short"]);
    expect(TORSO_WEAR_STYLES.sundress.sleeves).toBe("none");
    expect(TORSO_WEAR_STYLES.ball_gown.sleeves).toBe("puff");
  });

  test("the ball gown sweeps the floor in tiers, tied with a sash", () => {
    const gown = TORSO_WEAR_STYLES.ball_gown;
    expect(gown.hem!.hem).toBeGreaterThan(1.8);
    expect(gown.hem!.tiers!.count).toBeGreaterThan(1);
    expect(gown.sash).toBeDefined();
  });

  test("a printed piece resolves to its print; plain cloth to none", () => {
    expect(resolveWornTorso({ item_type_id: "gingham_dress" })?.pattern?.pattern_id).toBe("gingham");
    expect(resolveWornTorso({ item_type_id: "sundress", color: "#ffff00" })?.pattern).toBeNull();
  });
});

describe("footwear styles", () => {
  test("cuts every feet wearable", () => {
    for (const definition of listWearableItemTypes("feet")) {
      expect(FOOTWEAR_STYLES[definition.item_type_id]).toBeDefined();
    }
  });

  test("shoes have no shaft, boots one partway up the shin, iron boots in metal", () => {
    expect(FOOTWEAR_STYLES.cloth_shoes.shaft).toBe(0);
    for (const id of ["leather_boots", "iron_boots"] as const) {
      expect(FOOTWEAR_STYLES[id].shaft).toBeGreaterThan(0.2);
      expect(FOOTWEAR_STYLES[id].shaft).toBeLessThan(1);
    }
    expect(FOOTWEAR_STYLES.iron_boots.metal).toBe(true);
    expect(resolveWornFootwear(undefined)).toBeNull();
    expect(resolveWornFootwear({ item_type_id: "leather_boots" })?.style.shaft).toBe(FOOTWEAR_STYLES.leather_boots.shaft);
  });
});
