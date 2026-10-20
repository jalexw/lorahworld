import { describe, expect, it } from "bun:test";
import {
  WAND_ITEM_TYPE_IDS,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  WAND_ICON_RECIPES,
  WAND_SHAFT,
  WAND_SPRITES,
  WAND_TIPS,
  composeWandIcon,
  wandTipShapes,
} from "./wand-sprites";
import { countOpaquePixels, expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

const ALPHA = (x: number, y: number): number => (y * 16 + x) * 4 + 3;

describe("wand sprites", () => {
  it("draws the shared shaft and every tip at icon width", () => {
    expect(WAND_SHAFT).toHaveLength(16);
    for (const row of WAND_SHAFT) expect(row).toHaveLength(16);
    for (const shape of wandTipShapes) {
      expect(WAND_TIPS[shape]).toHaveLength(7);
      for (const row of WAND_TIPS[shape]) expect(row).toHaveLength(16);
    }
  });

  it("renders a 16×16 icon for every wand, every palette key resolving", () => {
    for (const id of WAND_ITEM_TYPE_IDS) {
      // rasterizeSprite throws on a key missing from the wand's palette
      const image = WAND_SPRITES[id]();
      expectIcon(image, 20);
      // Grip at the bottom left, tip at the top right, the corners clear
      expect(image.data[ALPHA(0, 0)]).toBe(0);
      expect(image.data[ALPHA(15, 15)]).toBe(0);
      expect(image.data[ALPHA(2, 12)]).toBe(255);
      // Every key the recipe draws with is in its palette
      const keys = new Set(composeWandIcon(WAND_ICON_RECIPES[id]).join("").replaceAll(".", ""));
      for (const key of keys) expect([id, key, key in WAND_ICON_RECIPES[id].palette]).toEqual([id, key, true]);
    }
  });

  it("gives every wand a look of its own", () => {
    const keys = new Set(WAND_ITEM_TYPE_IDS.map((id) => pixelKey(WAND_SPRITES[id]())));
    expect(keys.size).toBe(WAND_ITEM_TYPE_IDS.length);
  });

  it("is a thinner thing than a staff: under a third of the icon is drawn", () => {
    for (const id of WAND_ITEM_TYPE_IDS) {
      expect(countOpaquePixels(WAND_SPRITES[id]())).toBeLessThan(256 / 3);
    }
  });

  it("has a rendered icon under public/ at every wand's icon path", () => {
    for (const id of WAND_ITEM_TYPE_IDS) {
      const { icon_path } = getItemTypeDefinition(id);
      expect(icon_path).toBe(`/items/${id}.png`);
      expect([id, publicAssetExists(icon_path)]).toEqual([id, true]);
    }
  });
});
