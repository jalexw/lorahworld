import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { FOOD_SPRITES } from "./food-sprites";

describe("food sprites", () => {
  it("renders a 16×16 icon with transparent corners for every sprite-drawn food", () => {
    for (const [id, render] of Object.entries(FOOD_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(40);
      // ...and it is food
      expect(getItemTypeDefinition(id as keyof typeof FOOD_SPRITES).use_action?.kind).toBe(
        "consume",
      );
    }
  });
});
