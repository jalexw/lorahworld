import { describe, expect, it } from "bun:test";
import { listPotionDefinitions } from "@lorahworld/common/Potions";
import { getItemTypeDefinition, POTION_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import {
  FLASK_LIQUID_TOP_ROW,
  POTION_SPRITES,
  flaskSpriteRows,
  hexToRGBA,
  isFlaskItemType,
  renderGlassFlaskSprite,
  renderPotionSprite,
} from "./potion-sprites";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("potion sprites", () => {
  it("draws a 16×16 flask for the glass flask and every potion", () => {
    expect(Object.keys(POTION_SPRITES).sort()).toEqual(["glass_flask", ...POTION_ITEM_TYPE_IDS].sort());
    for (const render of Object.values(POTION_SPRITES)) {
      expectIcon(render(), 40);
    }
  });

  it("fills each potion's flask with its own colours, and leaves the glass flask empty", () => {
    const keys = new Set(Object.values(POTION_SPRITES).map((render) => pixelKey(render())));
    expect(keys.size).toBe(Object.keys(POTION_SPRITES).length);
    const empty = flaskSpriteRows(false).join("");
    expect(empty).not.toMatch(/[LMD]/);
    const filled = flaskSpriteRows(true);
    expect(filled.slice(0, FLASK_LIQUID_TOP_ROW).join("")).not.toMatch(/[LMD]/);
    expect(filled[FLASK_LIQUID_TOP_ROW]).toMatch(/L/);
    expect(filled.slice(FLASK_LIQUID_TOP_ROW + 1).join("")).toMatch(/M/);
    expect(filled.slice(FLASK_LIQUID_TOP_ROW + 1).join("")).toMatch(/D/);
  });

  it("paints the liquid in the potion's colours, seen through clear glass when empty", () => {
    const potion = listPotionDefinitions()[0]!;
    const image = renderPotionSprite(potion.colors);
    const rows = flaskSpriteRows(true);
    const y = FLASK_LIQUID_TOP_ROW + 1;
    const x = rows[y]!.indexOf("M");
    const offset = (y * 16 + x) * 4;
    expect(Array.from(image.data.slice(offset, offset + 4))).toEqual([...hexToRGBA(potion.colors.mid)]);
    // The empty flask's inside is translucent glass
    const glass = renderGlassFlaskSprite();
    const glassOffset = (y * 16 + x) * 4;
    expect(glass.data[glassOffset + 3]).toBeLessThan(255);
    expect(glass.data[glassOffset + 3]).toBeGreaterThan(0);
  });

  it("reads hex colours", () => {
    expect([...hexToRGBA("#ff8000")]).toEqual([255, 128, 0, 255]);
    expect([...hexToRGBA("#000000", 10)]).toEqual([0, 0, 0, 10]);
  });

  it("knows which items are flasks", () => {
    expect(isFlaskItemType("glass_flask")).toBe(true);
    expect(isFlaskItemType("healing_potion")).toBe(true);
    expect(isFlaskItemType("honey")).toBe(false);
  });

  it("has a rendered icon under public/ at every flask's icon path", () => {
    for (const item_type_id of Object.keys(POTION_SPRITES) as (keyof typeof POTION_SPRITES)[]) {
      const { icon_path } = getItemTypeDefinition(item_type_id);
      expect([item_type_id, publicAssetExists(icon_path)]).toEqual([item_type_id, true]);
    }
  });
});
