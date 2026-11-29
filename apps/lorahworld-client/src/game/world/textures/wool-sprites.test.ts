import { describe, expect, it } from "bun:test";
import { listDyeDefinitions } from "@lorahworld/common/Dyes";
import { DYE_ITEM_TYPE_IDS, WOOL_ITEM_TYPE_IDS, getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { DYE_SPRITES, WOOL_SPRITES, renderDyePouchSprite, woolSpriteRows } from "./wool-sprites";
import { hexToRGBA } from "./potion-sprites";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("wool, shears, bed and dye icons", () => {
  it("draws an icon for the wool kit and every dye, each with its rendered file", () => {
    expect(Object.keys(WOOL_SPRITES).sort()).toEqual([...WOOL_ITEM_TYPE_IDS, ...DYE_ITEM_TYPE_IDS].sort());
    for (const [item_type_id, render] of Object.entries(WOOL_SPRITES)) {
      expectIcon(render(), 30);
      const { icon_path } = getItemTypeDefinition(item_type_id as keyof typeof WOOL_SPRITES);
      expect([item_type_id, publicAssetExists(icon_path)]).toEqual([item_type_id, true]);
    }
  });

  it("gives every item its own picture, and leaves the corners clear", () => {
    const images = Object.values(WOOL_SPRITES).map((render) => render());
    expect(new Set(images.map(pixelKey)).size).toBe(images.length);
    for (const image of images) {
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
    }
  });

  it("fills one pouch with each dye's own colour, the linen alike in all", () => {
    const red = renderDyePouchSprite("#b3302c");
    const blue = renderDyePouchSprite("#3558a8");
    // The pouch's belly is the same linen…
    const belly = (9 * 16 + 5) * 4;
    expect(Array.from(red.data.slice(belly, belly + 4))).toEqual(Array.from(blue.data.slice(belly, belly + 4)));
    // …and its mouth holds the dye's powder
    for (const dye of listDyeDefinitions()) {
      const image = DYE_SPRITES[dye.item_type_id as keyof typeof DYE_SPRITES]();
      const powder = (3 * 16 + 7) * 4;
      expect(Array.from(image.data.slice(powder, powder + 4))).toEqual([...hexToRGBA(dye.color)]);
    }
  });

  it("puffs the wool out of soft creams with a rim, never a hard black outline", () => {
    const rows = woolSpriteRows();
    expect(rows).toHaveLength(16);
    expect(rows.every((row) => row.length === 16)).toBeTrue();
    const image = WOOL_SPRITES.wool();
    for (let i = 0; i < image.data.length; i += 4) {
      if (image.data[i + 3] === 255) {
        expect(Math.min(image.data[i]!, image.data[i + 1]!, image.data[i + 2]!)).toBeGreaterThan(100);
      }
    }
  });
});
