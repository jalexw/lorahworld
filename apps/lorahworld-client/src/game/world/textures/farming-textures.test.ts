import { describe, expect, it } from "bun:test";
import { BEE_HIVE_GROWTH_STAGES } from "@lorahworld/common/Blocks";
import { FARMING_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { listFarmBlockDefinitions } from "@lorahworld/common/Farming";
import {
  BEE_HIVE_FACES,
  countBeeHiveHoneyPixels,
  renderBeeHiveFace,
  renderBeeHiveHoneyMask,
} from "./bee-hive-textures";
import { getCropSpriteStageCount, renderCropSprite } from "./crop-sprites";
import { FARMING_SPRITES } from "./farming-sprites";
import { renderBlockFaceTexture } from "./block-face-textures";

function opaquePixels(image: { data: Uint8ClampedArray }): number {
  let opaque = 0;
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] === 255) opaque++;
  }
  return opaque;
}

describe("bee hive faces", () => {
  it("show more honey the fuller the hive, and none on an empty hive's sides", () => {
    expect(countBeeHiveHoneyPixels("side", 0)).toBe(0);
    for (const face of BEE_HIVE_FACES) {
      for (let stage = 1; stage < BEE_HIVE_GROWTH_STAGES; stage++) {
        expect(countBeeHiveHoneyPixels(face, stage)).toBeGreaterThanOrEqual(
          countBeeHiveHoneyPixels(face, stage - 1),
        );
      }
    }
    // A full hive is unmistakable from the front and from the top
    const full = BEE_HIVE_GROWTH_STAGES - 1;
    expect(countBeeHiveHoneyPixels("front", full)).toBeGreaterThan(
      countBeeHiveHoneyPixels("front", full - 1) + 10,
    );
    expect(countBeeHiveHoneyPixels("top", full)).toBeGreaterThan(20);
  });

  it("renders every face at every stage as an opaque 16×16 image", () => {
    for (const face of BEE_HIVE_FACES) {
      for (let stage = 0; stage < BEE_HIVE_GROWTH_STAGES; stage++) {
        const image = renderBeeHiveFace(face, stage);
        expect(image.width).toBe(16);
        expect(image.height).toBe(16);
        expect(opaquePixels(image)).toBe(256);
      }
    }
  });

  it("the front shows a dark entrance whatever the stage", () => {
    const image = renderBeeHiveFace("front", 0);
    const at = (x: number, y: number) => (y * 16 + x) * 4;
    const brightness = image.data[at(7, 10)]! + image.data[at(7, 10) + 1]! + image.data[at(7, 10) + 2]!;
    expect(brightness).toBeLessThan(120);
  });

  it("masks exactly the honey for the full hive's glow", () => {
    const full = BEE_HIVE_GROWTH_STAGES - 1;
    const mask = renderBeeHiveHoneyMask("front", full);
    let lit = 0;
    for (let i = 0; i < mask.data.length; i += 4) {
      if (mask.data[i] === 255) lit++;
    }
    expect(lit).toBe(countBeeHiveHoneyPixels("front", full));
  });
});

describe("crop sprites", () => {
  it("draw every crop at every one of its stages, taller as it grows", () => {
    for (const definition of listFarmBlockDefinitions()) {
      if (definition.kind !== "crop") continue;
      expect(getCropSpriteStageCount(definition.block_type)).toBe(definition.stage_names.length);
      let previousTop = 16;
      for (let stage = 0; stage < definition.stage_names.length; stage++) {
        const image = renderCropSprite(definition.block_type, stage);
        expect(image.width).toBe(16);
        expect(image.height).toBe(16);
        // The highest opaque row climbs (or holds) as the crop grows
        let top = 16;
        for (let i = 3; i < image.data.length; i += 4) {
          if (image.data[i] === 255) {
            top = Math.min(top, Math.floor((i - 3) / 4 / 16));
          }
        }
        expect(top).toBeLessThanOrEqual(previousTop);
        previousTop = top;
      }
      expect(previousTop).toBeLessThanOrEqual(1); // ripe: full height
    }
  });
});

describe("farming icons and soil", () => {
  it("draws a 16×16 icon for every farming item", () => {
    expect(Object.keys(FARMING_SPRITES).sort()).toEqual([...FARMING_ITEM_TYPE_IDS].sort());
    for (const render of Object.values(FARMING_SPRITES)) {
      const image = render();
      expect(image.width).toBe(16);
      expect(image.height).toBe(16);
      expect(opaquePixels(image)).toBeGreaterThan(20);
    }
  });

  it("gives tilled soil a furrowed top over plain dirt sides", () => {
    const top = renderBlockFaceTexture("TILLED_SOIL", "top")!;
    const side = renderBlockFaceTexture("TILLED_SOIL", "side")!;
    expect(top.data).not.toEqual(side.data);
    expect(side.data).toEqual(renderBlockFaceTexture("DIRT")!.data);
  });
});
