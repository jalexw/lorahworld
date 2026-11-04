import { describe, expect, it } from "bun:test";
import { FOUNTAIN_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { FOUNTAIN_SPRITES } from "./fountain-sprites";
import { VILLAGE_SPRITES } from "./village-sprites";
import { expectIcon, pixelKey } from "./sprite-test-helpers";

describe("the fountain's icon", () => {
  it("is drawn for the fountain item, its corners left clear", () => {
    expect(Object.keys(FOUNTAIN_SPRITES).sort()).toEqual([...FOUNTAIN_ITEM_TYPE_IDS].sort());
    const image = FOUNTAIN_SPRITES.fountain();
    expectIcon(image, 30);
    expect(image.data[3]).toBe(0);
    expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
  });

  it("shows water — more blue than red — and looks like no village block", () => {
    const image = FOUNTAIN_SPRITES.fountain();
    // The pool, just behind the basin's front rim
    const pool = (11 * 16 + 5) * 4;
    expect(image.data[pool + 2]! - image.data[pool]!).toBeGreaterThan(60);
    const others = Object.values(VILLAGE_SPRITES).map((render) => pixelKey(render()));
    expect(others).not.toContain(pixelKey(image));
  });
});
