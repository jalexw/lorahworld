import { describe, expect, test } from "bun:test";
import {
  LENS_FLARE_GLOW_RINGS,
  LENS_FLARE_SPRITE_SIZE,
  LENS_FLARE_SPRITES,
  renderLensFlareAtlas,
  renderLensFlareSprite,
  type LensFlareSprite,
} from "./lens-flare-sprites";

const SIZE = LENS_FLARE_SPRITE_SIZE;

function alphaAt(sprite: LensFlareSprite, x: number, y: number): number {
  return renderLensFlareSprite(sprite).data[(y * SIZE + x) * 4 + 3]!;
}

describe("lens flare sprites", () => {
  test("every sprite is a square of white pixels with a clear border", () => {
    for (const sprite of LENS_FLARE_SPRITES) {
      const image = renderLensFlareSprite(sprite);
      expect(image.width).toBe(SIZE);
      expect(image.height).toBe(SIZE);
      let drawn = 0;
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const i = (y * SIZE + x) * 4;
          const alpha = image.data[i + 3]!;
          if (alpha === 0) {
            continue;
          }
          drawn += 1;
          expect([image.data[i], image.data[i + 1], image.data[i + 2]]).toEqual([255, 255, 255]);
          // Nearest-neighbour sampling must never bleed into the next sprite
          expect({ sprite, on_border: x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1 }).toEqual({
            sprite,
            on_border: false,
          });
        }
      }
      expect(drawn).toBeGreaterThan(SIZE);
    }
  });

  test("every sprite is the same turned a quarter and mirrored", () => {
    for (const sprite of LENS_FLARE_SPRITES) {
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const alpha = alphaAt(sprite, x, y);
          expect(alphaAt(sprite, SIZE - 1 - x, y)).toBe(alpha);
          expect(alphaAt(sprite, y, x)).toBe(alpha);
        }
      }
    }
  });

  test("the glow steps down from its middle, never smoothly", () => {
    const row = SIZE / 2;
    const seen: number[] = [];
    for (let x = SIZE / 2; x < SIZE; x++) {
      const alpha = alphaAt("glow", x, row);
      if (seen[seen.length - 1] !== alpha) {
        seen.push(alpha);
      }
    }
    // One band per ring, then clear
    expect(seen).toEqual([...LENS_FLARE_GLOW_RINGS.map((ring) => ring.alpha), 0]);
  });

  test("the burst's rays reach further along the axes than the diagonals", () => {
    const middle = SIZE / 2;
    const reach = (dx: number, dy: number): number => {
      let far = 0;
      for (let step = 0; step < SIZE / 2; step++) {
        if (alphaAt("burst", middle + dx * step, middle + dy * step) > 60) {
          far = step * Math.hypot(dx, dy);
        }
      }
      return far;
    };
    expect(reach(1, 0)).toBeGreaterThan(reach(1, 1));
    expect(reach(1, 1)).toBeGreaterThan(4);
    expect(alphaAt("burst", middle, middle)).toBe(255);
  });

  test("the disc is filled and the ring nearly hollow, both with a bright rim", () => {
    const middle = SIZE / 2;
    const rim = Math.round(middle + middle * 0.8);
    expect(alphaAt("disc", rim, middle)).toBe(255);
    expect(alphaAt("ring", rim, middle)).toBe(255);
    expect(alphaAt("disc", middle, middle)).toBeGreaterThan(alphaAt("ring", middle, middle) * 3);
    expect(alphaAt("ring", middle, middle)).toBeGreaterThan(0);
  });

  test("the atlas is the sprites side by side, in order", () => {
    const atlas = renderLensFlareAtlas();
    expect(atlas.width).toBe(SIZE * LENS_FLARE_SPRITES.length);
    expect(atlas.height).toBe(SIZE);
    LENS_FLARE_SPRITES.forEach((sprite, index) => {
      const image = renderLensFlareSprite(sprite);
      for (let y = 0; y < SIZE; y++) {
        const from = (y * atlas.width + index * SIZE) * 4;
        expect(atlas.data.slice(from, from + SIZE * 4)).toEqual(image.data.slice(y * SIZE * 4, (y + 1) * SIZE * 4));
      }
    });
  });

  test("is deterministic", () => {
    expect(renderLensFlareAtlas().data).toEqual(renderLensFlareAtlas().data);
  });
});
