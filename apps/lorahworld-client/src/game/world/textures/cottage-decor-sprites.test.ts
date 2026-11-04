import { describe, expect, it } from "bun:test";
import { COTTAGE_DECOR_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { COTTAGE_DECOR_SPRITES, roseTrellisSprite } from "./cottage-decor-sprites";
import { COTTAGE_SPRITES } from "./cottage-sprites";
import { renderBlockFaceTexture } from "./block-face-textures";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("cottagecore icons", () => {
  it("draws an icon for every cottagecore item, each with its rendered file", () => {
    expect(Object.keys(COTTAGE_DECOR_SPRITES).sort()).toEqual([...COTTAGE_DECOR_ITEM_TYPE_IDS].sort());
    for (const [item_type_id, render] of Object.entries(COTTAGE_DECOR_SPRITES)) {
      expectIcon(render(), 20);
      expect(publicAssetExists(`/items/${item_type_id}.png`)).toBeTrue();
    }
  });

  it("gives every item its own picture, none the cottage's", () => {
    const keys = [...Object.values(COTTAGE_DECOR_SPRITES), ...Object.values(COTTAGE_SPRITES)].map((render) =>
      pixelKey(render()),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("leaves the drawn icons' corners clear", () => {
    for (const id of ["candles", "picnic_basket", "tea_table", "rose_trellis", "white_picket_fence"] as const) {
      const image = COTTAGE_DECOR_SPRITES[id]();
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
    }
    expect(roseTrellisSprite()).toHaveLength(16);
    expect(roseTrellisSprite().every((row) => row.length === 16)).toBeTrue();
  });

  it("checks the picnic blanket in red and white, and gives the quilt a rose heart", () => {
    const blanket = renderBlockFaceTexture("PICNIC_BLANKET", "top")!;
    const red = 0;
    const white = (2 * 16 + 2) * 4;
    expect(blanket.data[red]! - blanket.data[red + 1]!).toBeGreaterThan(80);
    expect(blanket.data[white + 1]!).toBeGreaterThan(200);
    const quilt = renderBlockFaceTexture("PATCHWORK_QUILT", "top")!;
    const heart = (7 * 16 + 7) * 4;
    expect(quilt.data[heart]! - quilt.data[heart + 1]!).toBeGreaterThan(80);
  });
});
