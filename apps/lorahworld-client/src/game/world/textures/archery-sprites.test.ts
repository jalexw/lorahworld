import { describe, expect, it } from "bun:test";
import { ARCHERY_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { ARCHERY_SPRITES } from "./archery-sprites";

describe("archery sprites", () => {
  it("renders a 16×16 icon with transparent corners for every archery item", () => {
    for (const id of ARCHERY_ITEM_TYPE_IDS) {
      const image = ARCHERY_SPRITES[id]();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(20);
    }
  });
});
