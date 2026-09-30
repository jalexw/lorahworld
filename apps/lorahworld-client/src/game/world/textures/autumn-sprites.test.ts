import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { AUTUMN_SPRITES } from "./autumn-sprites";

describe("autumn sprites", () => {
  it("renders a 16×16 icon with transparent corners for every sprite-drawn autumn item", () => {
    for (const [id, render] of Object.entries(AUTUMN_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(80);
      // ...and it places its block
      expect(getItemTypeDefinition(id as keyof typeof AUTUMN_SPRITES).use_action?.kind).toBe(
        "place_block",
      );
    }
  });
});
