import { describe, expect, it } from "bun:test";
import { FORTRESS_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import {
  BANNER_CLOTH_SPRITE,
  COBWEB_SPRITE,
  FORTRESS_SPRITES,
  IVY_SPRITE,
  renderBannerClothSprite,
} from "./fortress-sprites";
import { ARROW_SLIT_OVERLAY, CRACKED_BRICKS_OVERLAY, chiseledOverlay } from "./fortress-face-textures";
import { renderBlockFaceTexture } from "./block-face-textures";
import { countOpaquePixels, expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

/** The cube items, whose icons are their own faces. */
const CUBE_ITEMS = ["mossy_stone_bricks", "cracked_stone_bricks", "chiseled_stone_bricks", "arrow_slit"];

describe("castle icons", () => {
  it("draws every castle item that is not a cube, and every one has its rendered file", () => {
    expect(Object.keys(FORTRESS_SPRITES).sort()).toEqual(
      FORTRESS_ITEM_TYPE_IDS.filter((id) => !CUBE_ITEMS.includes(id)).sort(),
    );
    for (const render of Object.values(FORTRESS_SPRITES)) {
      expectIcon(render(), 20);
    }
    for (const item_type_id of FORTRESS_ITEM_TYPE_IDS) {
      expect(publicAssetExists(`/items/${item_type_id}.png`)).toBeTrue();
    }
  });

  it("gives every castle block its own picture", () => {
    const keys = [
      ...Object.values(FORTRESS_SPRITES).map((render) => pixelKey(render())),
      ...(["STONE_BRICKS", "MOSSY_STONE_BRICKS", "CRACKED_STONE_BRICKS", "CHISELED_STONE_BRICKS", "ARROW_SLIT"] as const).map(
        (block_type) => pixelKey(renderBlockFaceTexture(block_type)!),
      ),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("draws its sprites and painted faces to size", () => {
    for (const rows of [IVY_SPRITE, COBWEB_SPRITE, ARROW_SLIT_OVERLAY, CRACKED_BRICKS_OVERLAY, chiseledOverlay(true)]) {
      expect(rows).toHaveLength(16);
      expect(rows.every((row) => row.length === 16)).toBeTrue();
    }
    expect(BANNER_CLOTH_SPRITE).toHaveLength(16);
    expect(BANNER_CLOTH_SPRITE.every((row) => row.length === 12)).toBeTrue();
  });
});

describe("the castle sprites", () => {
  it("runs the ivy's stems on from the bottom of one block into the top of the next", () => {
    const stems = (row: string): number[] => [...row].flatMap((key, x) => (key === "s" ? [x] : []));
    const top = stems(IVY_SPRITE[0]!);
    const bottom = stems(IVY_SPRITE[15]!);
    for (const x of bottom) {
      expect(top.some((t) => Math.abs(t - x) <= 1)).toBeTrue();
    }
  });

  it("cuts the banner's ragged tails out of its foot, and leaves its gold hem whole", () => {
    const cloth = renderBannerClothSprite();
    const alphaAt = (x: number, y: number): number => cloth.data[(y * cloth.width + x) * 4 + 3]!;
    for (let x = 0; x < cloth.width; x++) {
      expect(alphaAt(x, 0)).toBe(255);
    }
    let torn = 0;
    for (let x = 0; x < cloth.width; x++) {
      if (alphaAt(x, cloth.height - 1) === 0) torn++;
    }
    expect(torn).toBeGreaterThan(cloth.width / 3);
  });

  it("strings the cobweb thin — more air than silk", () => {
    const web = FORTRESS_SPRITES.cobweb();
    expect(countOpaquePixels(web)).toBeLessThan(16 * 16 * 0.6);
  });

  it("darkens the arrow slit's loophole and keeps the cracked bricks' cracks dark", () => {
    const slit = renderBlockFaceTexture("ARROW_SLIT", "side")!;
    const middle = (10 * 16 + 8) * 4;
    expect(slit.data[middle]!).toBeLessThan(70);
    const plain = renderBlockFaceTexture("ARROW_SLIT", "top")!;
    expect(plain.data[middle]!).toBeGreaterThan(90);
    const cracked = renderBlockFaceTexture("CRACKED_STONE_BRICKS", "side")!;
    const crack = (5 * 16 + 5) * 4;
    expect(cracked.data[crack]!).toBeLessThan(95);
  });
});
