// texture-factory.ts
//
// Wraps the pure pixel images from pixel-textures.ts into three.js
// DataTextures (no canvas, no image decoding — a DataTexture takes the RGBA
// buffer as-is), cached per material so every terrain tile and every block
// of a type shares one GPU texture for the life of the page. Magnification
// is nearest-neighbour for a crisp pixel-art look; terrain and block faces
// still get mipmaps so the pattern does not shimmer in the distance.

import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from "three";
import type { TerrainType } from "@lorahworld/common/Terrain";
import {
  isFlowerBlockType,
  isUndergrowthBlockType,
  type BlockType,
  type FlowerBlockType,
  type UndergrowthBlockType,
} from "@lorahworld/common/Blocks";
import {
  renderDeadBushSprite,
  renderTallGrassSprite,
  renderTerrainTexture,
  type IPixelImage,
} from "./pixel-textures";
import { renderBlockFaceTexture, type BlockFace } from "./block-face-textures";
import { renderFlowerBlockSprite } from "./flower-sprites";
import { renderUndergrowthBlockSprite } from "./undergrowth-sprites";
import { renderCrackStageTexture } from "./crack-textures";
import {
  renderBeeHiveFace,
  renderBeeHiveHoneyMask,
  type BeeHiveFace,
} from "./bee-hive-textures";
import { renderCropSprite } from "./crop-sprites";
import { renderBannerClothSprite, renderCobwebSprite, renderIvySprite } from "./fortress-sprites";

export interface IPixelTextureOptions {
  /** Repeat (terrain, block faces) or clamp (sprites) beyond [0, 1]. */
  wrap: "repeat" | "clamp";
  /** Mipmapped minification (surfaces) or plain nearest (cut-out sprites). */
  mipmaps: boolean;
}

/**
 * A GPU texture from a pixel image. Pixel images are top row first (the
 * PNG/canvas convention) while three.js samples v = 0 at the *first* row of a
 * DataTexture, so the rows are flipped here rather than relying on the
 * upload-time flip — that way a sprite's sky is at the top on every backend.
 */
export function createPixelTexture(
  image: IPixelImage,
  { wrap, mipmaps }: IPixelTextureOptions,
): DataTexture {
  const { width, height } = image;
  const flipped = new Uint8Array(width * height * 4);
  const row_bytes = width * 4;
  for (let y = 0; y < height; y++) {
    const source = image.data.subarray(y * row_bytes, (y + 1) * row_bytes);
    flipped.set(source, (height - 1 - y) * row_bytes);
  }
  const texture = new DataTexture(
    flipped,
    width,
    height,
    RGBAFormat,
    UnsignedByteType,
  );
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT =
    wrap === "repeat" ? RepeatWrapping : ClampToEdgeWrapping;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = mipmaps;
  texture.minFilter = mipmaps ? LinearMipmapLinearFilter : NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

const terrainTextures = new Map<TerrainType, DataTexture>();
const blockFaceTextures = new Map<`${BlockType}#${BlockFace}`, DataTexture | null>();
const flowerTextures = new Map<string, DataTexture>();
const undergrowthTextures = new Map<string, DataTexture>();
let tallGrassTexture: DataTexture | null = null;
let deadBushTexture: DataTexture | null = null;
const crackStageTextures = new Map<number, DataTexture>();
const beeHiveTextures = new Map<string, DataTexture>();
const cropTextures = new Map<string, DataTexture>();

/** The tiling ground texture of a terrain type (see TERRAIN_TEXTURE_WORLD_SPAN). */
export function getTerrainTexture(terrain_type: TerrainType): DataTexture {
  let texture = terrainTextures.get(terrain_type);
  if (!texture) {
    texture = createPixelTexture(renderTerrainTexture(terrain_type), {
      wrap: "repeat",
      mipmaps: true,
    });
    terrainTextures.set(terrain_type, texture);
  }
  return texture;
}

/**
 * The texture of one face of a cube block type (the side unless asked
 * otherwise), or null for untextured cubes.
 */
export function getBlockFaceTexture(
  block_type: BlockType,
  face: BlockFace = "side",
): DataTexture | null {
  const key = `${block_type}#${face}` as const;
  if (!blockFaceTextures.has(key)) {
    const image = renderBlockFaceTexture(block_type, face);
    blockFaceTextures.set(
      key,
      image ? createPixelTexture(image, { wrap: "repeat", mipmaps: true }) : null,
    );
  }
  return blockFaceTextures.get(key) ?? null;
}

export function getTallGrassTexture(): DataTexture {
  if (!tallGrassTexture) {
    tallGrassTexture = createPixelTexture(renderTallGrassSprite(), {
      wrap: "clamp",
      mipmaps: false,
    });
  }
  return tallGrassTexture;
}

export function getDeadBushTexture(): DataTexture {
  if (!deadBushTexture) {
    deadBushTexture = createPixelTexture(renderDeadBushSprite(), {
      wrap: "clamp",
      mipmaps: false,
    });
  }
  return deadBushTexture;
}

/**
 * The sprite a `cross`-shaped block draws with: a flower's look, a fern or
 * mushroom's, the dead bush, or (for everything else) the grass tuft.
 */
export function getCrossSpriteTexture(
  block_type: BlockType,
  variant: number = 0,
): DataTexture {
  if (isFlowerBlockType(block_type)) {
    return getFlowerBlockTexture(block_type, variant);
  }
  if (isUndergrowthBlockType(block_type)) {
    return getUndergrowthBlockTexture(block_type, variant);
  }
  if (block_type === "DEAD_BUSH") {
    return getDeadBushTexture();
  }
  if (block_type === "COBWEB") {
    return getFortressSpriteTexture("cobweb");
  }
  return getTallGrassTexture();
}

/** The castle blocks' drawn sprites (see fortress-sprites.ts). */
export type FortressSprite = "cobweb" | "ivy" | "banner_cloth";

const FORTRESS_SPRITE_RENDERERS: Record<FortressSprite, () => IPixelImage> = {
  cobweb: renderCobwebSprite,
  ivy: renderIvySprite,
  banner_cloth: renderBannerClothSprite,
};

const fortressSpriteTextures = new Map<FortressSprite, DataTexture>();

/**
 * One of the castle blocks' sprites: the cobweb on its crossed planes, the
 * ivy flat on a wall, the banner's cloth. Clamped and crisp like the plant
 * sprites; the ivy repeats, so a column of it runs on from block to block.
 */
export function getFortressSpriteTexture(sprite: FortressSprite): DataTexture {
  let texture = fortressSpriteTextures.get(sprite);
  if (!texture) {
    texture = createPixelTexture(FORTRESS_SPRITE_RENDERERS[sprite](), {
      wrap: sprite === "ivy" ? "repeat" : "clamp",
      mipmaps: false,
    });
    fortressSpriteTextures.set(sprite, texture);
  }
  return texture;
}

/** The sprite of one look (`variant`) of a flower block type. */
export function getFlowerBlockTexture(
  block_type: FlowerBlockType,
  variant: number = 0,
): DataTexture {
  const key = `${block_type}#${variant}`;
  let texture = flowerTextures.get(key);
  if (!texture) {
    texture = createPixelTexture(renderFlowerBlockSprite(block_type, variant), {
      wrap: "clamp",
      mipmaps: false,
    });
    flowerTextures.set(key, texture);
  }
  return texture;
}

/** The sprite of one look (`variant`) of an undergrowth block type. */
export function getUndergrowthBlockTexture(
  block_type: UndergrowthBlockType,
  variant: number = 0,
): DataTexture {
  const key = `${block_type}#${variant}`;
  let texture = undergrowthTextures.get(key);
  if (!texture) {
    texture = createPixelTexture(renderUndergrowthBlockSprite(block_type, variant), {
      wrap: "clamp",
      mipmaps: false,
    });
    undergrowthTextures.set(key, texture);
  }
  return texture;
}

/**
 * The crack overlay of one block-breaking stage (see crack-textures.ts).
 * Clamped, unmipmapped: it is draped over a single block at a time and read
 * up close, so the pixel art should stay crisp.
 */
export function getCrackStageTexture(stage: number): DataTexture {
  let texture = crackStageTextures.get(stage);
  if (!texture) {
    texture = createPixelTexture(renderCrackStageTexture(stage), {
      wrap: "clamp",
      mipmaps: false,
    });
    crackStageTextures.set(stage, texture);
  }
  return texture;
}

/**
 * One face of the bee hive at a fill stage (see bee-hive-textures.ts), or
 * with `honey_mask` its honey alone as a mask — the full hive's emissive
 * map. Mipmapped and repeating like the other cube faces.
 */
export function getBeeHiveFaceTexture(
  face: BeeHiveFace,
  stage: number,
  honey_mask: boolean = false,
): DataTexture {
  const key = `${face}#${stage}#${honey_mask ? "mask" : "face"}`;
  let texture = beeHiveTextures.get(key);
  if (!texture) {
    texture = createPixelTexture(
      honey_mask ? renderBeeHiveHoneyMask(face, stage) : renderBeeHiveFace(face, stage),
      { wrap: "repeat", mipmaps: true },
    );
    beeHiveTextures.set(key, texture);
  }
  return texture;
}

/** The stalk sprite of a crop at a growth stage (see crop-sprites.ts). */
export function getCropSpriteTexture(block_type: BlockType, stage: number): DataTexture {
  const key = `${block_type}#${stage}`;
  let texture = cropTextures.get(key);
  if (!texture) {
    texture = createPixelTexture(renderCropSprite(block_type, stage), {
      wrap: "clamp",
      mipmaps: false,
    });
    cropTextures.set(key, texture);
  }
  return texture;
}
