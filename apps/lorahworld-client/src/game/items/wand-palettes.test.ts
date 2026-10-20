import { describe, expect, test } from "bun:test";
import { WAND_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { WAND_ICON_RECIPES } from "@/game/world/textures/wand-sprites";
import { WAND_MODEL_LOOKS } from "./wand-palettes";
import { getWandAccentMarks } from "./wand/wand-accent-marks";
import { WAND_COLLAR_HEIGHT, WAND_GRIP_LENGTH, WAND_SHAFT_TOP_Y, wandShaftRadiusAt } from "./wand-dimensions";
import { paletteHex } from "./palette-color";

const HEX = /^#[0-9a-f]{6}$/;

describe("wand model looks", () => {
  test("every wand has a look painted from its icon's palette, with its icon's tip", () => {
    for (const id of WAND_ITEM_TYPE_IDS) {
      const look = WAND_MODEL_LOOKS[id];
      const { palette, tip } = WAND_ICON_RECIPES[id];
      expect(look.tip).toBe(tip);
      expect(look.wood).toBe(paletteHex(palette, "w"));
      expect(look.tip_body).toBe(paletteHex(palette, "m"));
      expect(look.accent_color).toBe(paletteHex(palette, "x"));
      for (const color of [look.wood_shade, look.grip, look.pommel, look.collar, look.tip_edge, look.tip_core]) {
        expect(color).toMatch(HEX);
      }
      expect(look.glow_intensity).toBeGreaterThanOrEqual(0);
      expect(look.glow_intensity).toBeLessThanOrEqual(1);
      expect(look.collar_metalness).toBeGreaterThanOrEqual(0);
      expect(look.collar_metalness).toBeLessThanOrEqual(1);
    }
  });

  test("a wand's accent marks sit on the shaft between the grip and the collar", () => {
    for (const id of WAND_ITEM_TYPE_IDS) {
      for (const mark of getWandAccentMarks(WAND_MODEL_LOOKS[id].accent)) {
        expect(mark.y).toBeGreaterThan(WAND_GRIP_LENGTH / 2);
        expect(mark.y).toBeLessThan(WAND_SHAFT_TOP_Y);
        // A speck sunk into the wood still shows on its surface
        expect(mark.offset + mark.size).toBeGreaterThan(0);
      }
    }
    expect(getWandAccentMarks(null)).toEqual([]);
  });

  test("the shaft tapers from the pommel to the collar", () => {
    expect(wandShaftRadiusAt(0)).toBeGreaterThan(wandShaftRadiusAt(WAND_SHAFT_TOP_Y));
    expect(wandShaftRadiusAt(WAND_SHAFT_TOP_Y + WAND_COLLAR_HEIGHT)).toBe(
      wandShaftRadiusAt(WAND_SHAFT_TOP_Y),
    );
  });

  test("the wands look different from each other", () => {
    const looks = new Set(WAND_ITEM_TYPE_IDS.map((id) => JSON.stringify(WAND_MODEL_LOOKS[id])));
    expect(looks.size).toBe(WAND_ITEM_TYPE_IDS.length);
  });
});
