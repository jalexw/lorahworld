import { describe, expect, it } from "bun:test";
import {
  COOKING_ITEM_TYPE_IDS,
  COTTAGE_ITEM_TYPE_IDS,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import { COTTAGE_SPRITES } from "./cottage-sprites";
import { COOKING_SPRITES } from "./cooking-sprites";
import { LIGHT_SPRITES, LANTERN_SPRITE_PALETTE } from "./light-sprites";
import { expectIcon, pixelKey } from "./sprite-test-helpers";

describe("cottage and cooking icons", () => {
  it("draws an icon for every cottage item and every dish", () => {
    expect(Object.keys(COTTAGE_SPRITES).sort()).toEqual([...COTTAGE_ITEM_TYPE_IDS].sort());
    expect(Object.keys(COOKING_SPRITES).sort()).toEqual([...COOKING_ITEM_TYPE_IDS].sort());
    for (const render of [...Object.values(COTTAGE_SPRITES), ...Object.values(COOKING_SPRITES)]) {
      expectIcon(render(), 30);
    }
    expectIcon(LIGHT_SPRITES.lantern(), 60);
  });

  it("cuts the cubes' icons out solid, and leaves the drawn ones' corners clear", () => {
    for (const id of ["cherry_planks", "birch_planks", "hay_bale", "bookshelf", "woven_rug"] as const) {
      const image = COTTAGE_SPRITES[id]();
      for (let i = 3; i < image.data.length; i += 4) {
        expect(image.data[i]).toBe(255);
      }
    }
    for (const render of [COTTAGE_SPRITES.flower_pot, ...Object.values(COOKING_SPRITES), LIGHT_SPRITES.lantern]) {
      const image = render();
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
    }
  });

  it("gives every item its own picture", () => {
    const keys = [
      ...Object.values(COTTAGE_SPRITES),
      ...Object.values(COOKING_SPRITES),
      LIGHT_SPRITES.lantern,
    ].map((render) => pixelKey(render()));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("glows warm in the lantern's glass", () => {
    for (const key of ["G", "y", "w"] as const) {
      const [r, g, b] = LANTERN_SPRITE_PALETTE[key]!;
      expect(r).toBe(255);
      expect(g).toBeGreaterThan(b);
    }
    expect(getItemTypeDefinition("lantern").icon_path).toBe("/items/lantern.png");
  });
});
