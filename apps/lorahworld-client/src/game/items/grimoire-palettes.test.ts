import { describe, expect, test } from "bun:test";
import { GRIMOIRE_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { GRIMOIRE_ICON_RECIPES } from "@/game/world/textures/grimoire-sprites";
import { GRIMOIRE_MODEL_LOOKS } from "./grimoire-palettes";
import { paletteHex } from "./palette-color";

const HEX = /^#[0-9a-f]{6}$/;

describe("grimoire model looks", () => {
  test("every grimoire is bound in its icon's colours", () => {
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) {
      const look = GRIMOIRE_MODEL_LOOKS[id];
      const { palette } = GRIMOIRE_ICON_RECIPES[id];
      expect(look.cover).toBe(paletteHex(palette, "b"));
      expect(look.spine).toBe(paletteHex(palette, "s"));
      expect(look.pages).toBe(paletteHex(palette, "P"));
      expect(look.clasp).toBe(paletteHex(palette, "k"));
      for (const color of [look.cover_edge, look.bands, look.buckle]) {
        expect(color).toMatch(HEX);
      }
      for (const glow of [look.emblem_glow, look.clasp_glow]) {
        expect(glow).toBeGreaterThanOrEqual(0);
        expect(glow).toBeLessThanOrEqual(2);
      }
    }
  });

  test("only the crackling clasp of Judradjim's grimoire glows", () => {
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) {
      expect([id, GRIMOIRE_MODEL_LOOKS[id].clasp_glow > 0]).toEqual([id, id === "grimoire_judradjim"]);
    }
  });
});
