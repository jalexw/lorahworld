import { describe, expect, it } from "bun:test";
import { TERRAIN_TYPES } from "@lorahworld/common/Terrain";
import {
  BLOCK_TYPES,
  LEAF_BLOCK_TYPES,
  getBlockTypeDefinition,
  isPortalBlockType,
} from "@lorahworld/common/Blocks";
import {
  BLOCK_FACE_TEXTURE_SIZE,
  PIXELS_PER_WORLD_UNIT,
  TERRAIN_TEXTURE_RECIPES,
  TERRAIN_TEXTURE_SIZE,
  TERRAIN_TEXTURE_WORLD_SPAN,
  rasterizeSprite,
  renderBerriesSprite,
  renderStoneAxeSprite,
  renderBerryBushSprite,
  renderBushSprite,
  renderStonesSprite,
  renderSurfaceTexture,
  renderTallGrassSprite,
  renderTerrainTexture,
  tileableValueNoise,
  type IPixelImage,
} from "./pixel-textures";
import { FLOWER_VARIANTS, renderFlowerSprite } from "./flower-sprites";
import {
  BLOCK_FACES,
  hasPerFaceTextures,
  renderBlockFaceTexture,
} from "./block-face-textures";
import { isPaintedBlockType } from "./painted-block-faces";

function pixelAt(image: IPixelImage, x: number, y: number): number[] {
  const offset = (y * image.width + x) * 4;
  return [...image.data.slice(offset, offset + 4)];
}

function distinctColors(image: IPixelImage): number {
  const seen = new Set<string>();
  for (let i = 0; i < image.data.length; i += 4) {
    seen.add(image.data.slice(i, i + 4).join(","));
  }
  return seen.size;
}

/**
 * How harsh a texture looks up close: the mean colour step between a pixel
 * and its right and lower neighbours (wrapping), per channel.
 */
function harshness(image: IPixelImage): number {
  const { width, height, data } = image;
  let total = 0;
  let steps = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const here = (y * width + x) * 4;
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ] as const) {
        const there = (((y + dy) % height) * width + ((x + dx) % width)) * 4;
        for (let channel = 0; channel < 3; channel++) {
          total += Math.abs(data[here + channel]! - data[there + channel]!);
        }
        steps += 3;
      }
    }
  }
  return total / steps;
}

describe("tileableValueNoise", () => {
  it("wraps at the period so textures tile seamlessly", () => {
    const period = 4;
    const cell = 16;
    for (let i = 0; i < 40; i++) {
      const x = i * 3.7;
      const y = i * 1.3;
      const here = tileableValueNoise(7, x, y, cell, period);
      const wrapped = tileableValueNoise(
        7,
        x + period * cell,
        y - period * cell,
        cell,
        period,
      );
      expect(wrapped).toBeCloseTo(here, 10);
    }
  });

  it("stays within [0, 1) and is deterministic", () => {
    for (let i = 0; i < 100; i++) {
      const value = tileableValueNoise(123, i * 0.9, i * 2.1, 8, 8);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      expect(tileableValueNoise(123, i * 0.9, i * 2.1, 8, 8)).toBe(value);
    }
  });
});

describe("terrain textures", () => {
  it("renders an opaque, varied texture for every terrain type", () => {
    for (const terrain_type of TERRAIN_TYPES) {
      const image = renderTerrainTexture(terrain_type);
      expect(image.width).toBe(TERRAIN_TEXTURE_SIZE);
      expect(image.height).toBe(TERRAIN_TEXTURE_SIZE);
      expect(image.data).toHaveLength(TERRAIN_TEXTURE_SIZE ** 2 * 4);
      for (let i = 3; i < image.data.length; i += 4) {
        expect(image.data[i]).toBe(255);
      }
      // Noise and flecks give the material character: never one flat colour
      expect(distinctColors(image)).toBeGreaterThan(8);
    }
  });

  it("is deterministic", () => {
    const a = renderTerrainTexture("GRASS");
    const b = renderTerrainTexture("GRASS");
    expect([...a.data]).toEqual([...b.data]);
  });

  it("spans whole world units at the shared pixel density", () => {
    expect(TERRAIN_TEXTURE_SIZE).toBe(
      TERRAIN_TEXTURE_WORLD_SPAN * PIXELS_PER_WORLD_UNIT,
    );
    expect(BLOCK_FACE_TEXTURE_SIZE).toBe(PIXELS_PER_WORLD_UNIT);
  });

  it("paints the ground softly: gentle steps between pixels, softer than the same recipe drawn crisp", () => {
    for (const terrain_type of TERRAIN_TYPES) {
      const recipe = TERRAIN_TEXTURE_RECIPES[terrain_type];
      const soft = harshness(renderTerrainTexture(terrain_type));
      const crisp = harshness(renderSurfaceTexture({ ...recipe, softness: 0 }, TERRAIN_TEXTURE_SIZE));
      // The old speckled ground stepped 6–15 levels between neighbours
      expect(soft).toBeLessThan(6.5);
      expect(soft).toBeLessThan(crisp * 0.85);
    }
  });

  it("scatters the meadow's tufts and flowers over the grass", () => {
    const motifs = TERRAIN_TEXTURE_RECIPES.GRASS.motifs ?? [];
    expect(motifs.length).toBeGreaterThanOrEqual(2);
    // A recipe without its motifs is a different, plainer texture
    const plain = renderSurfaceTexture(
      { ...TERRAIN_TEXTURE_RECIPES.GRASS, motifs: undefined },
      TERRAIN_TEXTURE_SIZE,
    );
    expect(plain.data).not.toEqual(renderTerrainTexture("GRASS").data);
  });

  it("keeps a recipe's tile seamless: opposite edges continue each other", () => {
    // With a flat contrast-only recipe the two edges must be near-identical
    // (the wrapped noise is continuous across them).
    const size = 32;
    const image = renderSurfaceTexture(
      { seed: 42, base: [128, 128, 128], contrast: 0.3 },
      size,
    );
    let total_difference = 0;
    for (let y = 0; y < size; y++) {
      const left = pixelAt(image, 0, y)[0]!;
      const right = pixelAt(image, size - 1, y)[0]!;
      total_difference += Math.abs(left - right);
    }
    // One noise cell step across the seam: small, never a hard edge
    expect(total_difference / size).toBeLessThan(10);
  });
});

describe("block textures", () => {
  it("textures every cube block except the portals (and the rift) and the hive, and tilled soil's and the carpets' slabs", () => {
    for (const block_type of BLOCK_TYPES) {
      const definition = getBlockTypeDefinition(block_type);
      const image = renderBlockFaceTexture(block_type);
      // The hive is drawn per fill stage (bee-hive-textures.ts); tilled
      // soil and the carpets (the castle's, the woven rug) are the
      // non-cubes with a face recipe, their slabs
      const textured =
        (definition.shape === "cube" && !isPortalBlockType(block_type) && block_type !== "BEE_HIVE") ||
        block_type === "TILLED_SOIL" ||
        definition.shape === "carpet";
      if (!textured) {
        expect(image).toBeNull();
        continue;
      }
      expect(image).not.toBeNull();
      expect(image!.width).toBe(BLOCK_FACE_TEXTURE_SIZE);
      expect(distinctColors(image!)).toBeGreaterThan(4);
      for (const face of BLOCK_FACES) {
        expect(renderBlockFaceTexture(block_type, face)!.width).toBe(
          BLOCK_FACE_TEXTURE_SIZE,
        );
      }
    }
  });

  it("gives logs, cacti, the wizard totem, sandstone, tilled soil, turf, the crafting stations and the painted cottage, village, cottagecore, castle and yard blocks different textures top and side, and the same all round otherwise", () => {
    const perFace = BLOCK_TYPES.filter(hasPerFaceTextures);
    expect(perFace).toEqual([
      "WOOD_LOG",
      "CACTUS",
      "PINE_LOG",
      "ACACIA_LOG",
      "JUNGLE_LOG",
      "CHERRY_LOG",
      "DEAD_LOG",
      "WIZARD_TOTEM",
      "BIRCH_LOG",
      "SANDSTONE",
      "MAPLE_LOG",
      "ASPEN_LOG",
      "TILLED_SOIL",
      "GRASS_BLOCK",
      "WORKBENCH",
      "ALCHEMY_TABLE",
      "HAY_BALE",
      "BOOKSHELF",
      "WOVEN_RUG",
      "TIMBER_FRAME",
      "BARREL",
      "PANTRY_SHELF",
      "CROCKERY_DRESSER",
      "PATCHWORK_QUILT",
      "PICNIC_BLANKET",
      "CRACKED_STONE_BRICKS",
      "CHISELED_STONE_BRICKS",
      "ARROW_SLIT",
      "CRATE",
      "WOODPILE",
    ]);
    for (const block_type of BLOCK_TYPES) {
      const image = renderBlockFaceTexture(block_type, "side");
      if (!image) continue;
      const top = renderBlockFaceTexture(block_type, "top")!;
      const bottom = renderBlockFaceTexture(block_type, "bottom")!;
      if (block_type === "GRASS_BLOCK") {
        // Turf is earth underneath, like its sides
        expect(bottom.data).toEqual(image.data);
      } else if (isPaintedBlockType(block_type)) {
        // A painted block is plain underneath (a station's boards, a
        // rug's backing), with nothing drawn on them
        expect(bottom.data).not.toEqual(top.data);
        expect(bottom.data).not.toEqual(image.data);
      } else {
        // A missing bottom recipe reuses the top: the cut ends of a log match
        expect(bottom.data).toEqual(top.data);
      }
      if (hasPerFaceTextures(block_type)) {
        expect(top.data).not.toEqual(image.data);
      } else {
        expect(top.data).toEqual(image.data);
      }
    }
  });

  it("gives every tree's canopy its own leaf texture", () => {
    const images = LEAF_BLOCK_TYPES.map((block_type) => renderBlockFaceTexture(block_type)!);
    for (let i = 0; i < images.length; i++) {
      for (let j = i + 1; j < images.length; j++) {
        expect(images[i]!.data).not.toEqual(images[j]!.data);
      }
    }
    // Cherry blossom is pink: red leads green everywhere on average
    const cherry = renderBlockFaceTexture("CHERRY_LEAVES")!;
    let red = 0, green = 0;
    for (let i = 0; i < cherry.data.length; i += 4) {
      red += cherry.data[i]!;
      green += cherry.data[i + 1]!;
    }
    expect(red).toBeGreaterThan(green);
  });

  it("lays sandstone's sides in horizontal beds", () => {
    // Strata run across the face: brightness changes far more from row to
    // row than from column to column
    const side = renderBlockFaceTexture("SANDSTONE", "side")!;
    const size = side.width;
    const brightness = (x: number, y: number): number => {
      const [r, g, b] = pixelAt(side, x, y);
      return r! + g! + b!;
    };
    const spread = (values: number[]): number =>
      Math.max(...values) - Math.min(...values);
    const rowMeans: number[] = [];
    const columnMeans: number[] = [];
    for (let i = 0; i < size; i++) {
      let row = 0;
      let column = 0;
      for (let j = 0; j < size; j++) {
        row += brightness(j, i);
        column += brightness(i, j);
      }
      rowMeans.push(row / size);
      columnMeans.push(column / size);
    }
    expect(spread(rowMeans)).toBeGreaterThan(spread(columnMeans) * 1.5);
  });

  it("speckles mossy stone green over the stone's grey", () => {
    const mossy = renderBlockFaceTexture("MOSSY_STONE")!;
    let greenish = 0;
    for (let i = 0; i < mossy.data.length; i += 4) {
      if (mossy.data[i + 1]! > mossy.data[i]! + 20) greenish++;
    }
    expect(greenish).toBeGreaterThan(20);
  });

  it("draws growth rings on a log's end grain inside a bark rim", () => {
    const end = renderBlockFaceTexture("WOOD_LOG", "top")!;
    const size = end.width;
    // The outermost pixels are bark-dark; the centre is pale wood.
    const corner = pixelAt(end, 0, 0);
    const centre = pixelAt(end, size / 2, size / 2);
    expect(corner[0]! + corner[1]! + corner[2]!).toBeLessThan(
      centre[0]! + centre[1]! + centre[2]!,
    );
    // Walking out from the centre crosses alternating light and dark
    // bands: several ring pixels darker than the wood between them.
    const row: number[] = [];
    for (let x = size / 2; x < size - 1; x++) {
      const [r, g, b] = pixelAt(end, x, size / 2);
      row.push(r! + g! + b!);
    }
    const darkBands = row.filter((sum, i) => i > 0 && sum < row[i - 1]! - 30);
    expect(darkBands.length).toBeGreaterThanOrEqual(2);
  });

  it("cuts block faces from the same recipe as the matching terrain", () => {
    // The first 16x16 block of the dirt terrain tile and the dirt block face
    // are both rendered at 16 px/unit from one recipe, so they share their
    // palette (the exact pixels differ since the noise wraps at different
    // sizes).
    const terrain = renderTerrainTexture("DIRT");
    const face = renderBlockFaceTexture("DIRT")!;
    const terrainColors = new Set<string>();
    for (let i = 0; i < terrain.data.length; i += 4) {
      terrainColors.add(terrain.data.slice(i, i + 3).join(","));
    }
    let shared = 0;
    let total = 0;
    for (let i = 0; i < face.data.length; i += 4) {
      total++;
      if (terrainColors.has(face.data.slice(i, i + 3).join(","))) shared++;
    }
    expect(shared / total).toBeGreaterThan(0.5);
  });
});

describe("sprites", () => {
  it("rasterizes palette rows with '.' transparent", () => {
    const image = rasterizeSprite(["a.", ".a"], { a: [1, 2, 3, 255] });
    expect(image.width).toBe(2);
    expect(image.height).toBe(2);
    expect(pixelAt(image, 0, 0)).toEqual([1, 2, 3, 255]);
    expect(pixelAt(image, 1, 0)).toEqual([0, 0, 0, 0]);
    expect(pixelAt(image, 1, 1)).toEqual([1, 2, 3, 255]);
    expect(() => rasterizeSprite(["a", "aa"], { a: [0, 0, 0, 255] })).toThrow();
    expect(() => rasterizeSprite(["x"], { a: [0, 0, 0, 255] })).toThrow();
  });

  it("draws the plant sprites with transparent surroundings and an opaque base", () => {
    const sprites = [
      renderTallGrassSprite(),
      ...FLOWER_VARIANTS.map((variant) => renderFlowerSprite(variant)),
      renderStonesSprite(),
      renderBushSprite(),
      renderBerryBushSprite(),
      renderBerriesSprite(),
      renderStoneAxeSprite(),
    ];
    for (const sprite of sprites) {
      expect(sprite.width).toBe(16);
      expect(sprite.height).toBe(16);
      // Corners are always sky
      expect(pixelAt(sprite, 0, 0)[3]).toBe(0);
      expect(pixelAt(sprite, 15, 15)[3]).toBe(0);
      let opaque = 0;
      for (let i = 3; i < sprite.data.length; i += 4) {
        if (sprite.data[i] === 255) opaque++;
      }
      expect(opaque).toBeGreaterThan(20);
      expect(opaque).toBeLessThan(200);
    }
  });

  it("draws the berry bush as the bush with berries on it", () => {
    const bush = renderBushSprite();
    const berryBush = renderBerryBushSprite();
    let differing = 0;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const a = pixelAt(bush, x, y);
        const b = pixelAt(berryBush, x, y);
        // Same silhouette
        expect(a[3]).toBe(b[3]);
        if (a.join(",") !== b.join(",")) {
          differing++;
          // ...and every difference is a berry (red dominates)
          expect(b[0]!).toBeGreaterThan(b[1]! + b[2]!);
        }
      }
    }
    expect(differing).toBeGreaterThanOrEqual(5);
  });
});
