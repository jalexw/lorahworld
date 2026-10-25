import { describe, expect, it } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { LIGHT_SPRITES, TORCH_SPRITE_PALETTE } from "./light-sprites";

describe("light sprites", () => {
  it("renders a 16×16 icon with transparent corners for every sprite-drawn light", () => {
    for (const [id, render] of Object.entries(LIGHT_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < image.data.length; i += 4) {
        if (image.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(30);
      // ...and it is a light
      expect(getItemTypeDefinition(id as keyof typeof LIGHT_SPRITES).held_light).toBeDefined();
    }
  });

  it("burns warm: the flame and its core are orange to pale yellow", () => {
    for (const key of ["f", "c", "y"] as const) {
      const [r, g, b] = TORCH_SPRITE_PALETTE[key]!;
      expect(r).toBe(255);
      expect(g).toBeGreaterThan(b);
    }
  });
});
