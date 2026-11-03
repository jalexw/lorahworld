import { describe, expect, it } from "bun:test";
import { VILLAGE_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { VILLAGE_SPRITES } from "./village-sprites";
import { COOKING_SPRITES } from "./cooking-sprites";
import { renderStonePickaxeSprite, renderStoneAxeSprite } from "./pixel-textures";
import { renderBlockFaceTexture } from "./block-face-textures";
import { expectIcon, pixelKey } from "./sprite-test-helpers";

describe("village icons", () => {
  it("draws an icon for every village item, and the pickaxe and the new dishes", () => {
    expect(Object.keys(VILLAGE_SPRITES).sort()).toEqual([...VILLAGE_ITEM_TYPE_IDS].sort());
    for (const render of Object.values(VILLAGE_SPRITES)) {
      expectIcon(render(), 30);
    }
    expectIcon(renderStonePickaxeSprite(), 30);
    expectIcon(COOKING_SPRITES.roast_meat(), 30);
    expectIcon(COOKING_SPRITES.honey_cake(), 30);
  });

  it("cuts the cubes' icons out solid; the stairs and the drawn ones leave their corners clear", () => {
    for (const id of ["pine_planks", "thatch", "clay_bricks", "plaster", "timber_frame", "barrel"] as const) {
      const image = VILLAGE_SPRITES[id]();
      for (let i = 3; i < image.data.length; i += 4) {
        expect(image.data[i]).toBe(255);
      }
    }
    for (const id of ["oak_stairs", "thatch_stairs"] as const) {
      // The low tread is on the right: the top right corner is clear
      expect(VILLAGE_SPRITES[id]().data[15 * 4 + 3]).toBe(0);
    }
    for (const id of ["glass_window", "oak_table", "oak_chair"] as const) {
      const image = VILLAGE_SPRITES[id]();
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
    }
  });

  it("gives every item its own picture, the pickaxe apart from the axe", () => {
    const keys = [...Object.values(VILLAGE_SPRITES), renderStonePickaxeSprite, renderStoneAxeSprite].map(
      (render) => pixelKey(render()),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("frames the timber frame's plaster in dark beams, and hoops the barrel", () => {
    const frame = renderBlockFaceTexture("TIMBER_FRAME")!;
    const plaster = renderBlockFaceTexture("PLASTER")!;
    // The frame's edge is dark oak; the plaster's is pale
    expect(frame.data[0]!).toBeLessThan(plaster.data[0]! - 60);
    const barrel = renderBlockFaceTexture("BARREL")!;
    const hoop = (3 * 16 + 8) * 4;
    const stave = (8 * 16 + 8) * 4;
    // The hoop is grey iron, the staves warm oak
    expect(Math.abs(barrel.data[hoop]! - barrel.data[hoop + 2]!)).toBeLessThan(30);
    expect(barrel.data[stave]! - barrel.data[stave + 2]!).toBeGreaterThan(40);
  });
});
