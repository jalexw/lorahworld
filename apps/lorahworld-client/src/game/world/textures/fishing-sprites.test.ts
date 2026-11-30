import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition, isItemTypeId } from "@lorahworld/common/Inventory";
import { FISHING_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { FISHING_SPRITES } from "./fishing-sprites";

describe("fishing sprites", () => {
  it("draws a 16×16 icon with transparent corners for the rod and every fish", () => {
    expect(Object.keys(FISHING_SPRITES).sort()).toEqual([...FISHING_ITEM_TYPE_IDS].sort());
    for (const [id, render] of Object.entries(FISHING_SPRITES)) {
      expect(isItemTypeId(id)).toBe(true);
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(image.data[3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(40);
      // ...and the icon its item type points at
      expect(getItemTypeDefinition(id as keyof typeof FISHING_SPRITES).icon_path).toBe(`/items/${id}.png`);
    }
  });
});
