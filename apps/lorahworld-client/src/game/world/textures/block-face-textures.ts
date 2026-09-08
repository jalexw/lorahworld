// block-face-textures.ts
//
// The pixel-art recipes of the cube blocks' faces. Most cubes are the same
// material all round (a dirt block is the dirt terrain recipe on every
// face), but a block may give its `top`, `bottom` and `side` faces
// different recipes: a log shows bark on its sides and growth rings at its
// cut ends, a cactus its ribbed skin on the sides and its flesh on top. The
// renderer draws such a block with one material per face group of the box
// geometry (see `blocks/block-appearance.ts`), so the same block placed
// any way up reads correctly.

import type { BlockType } from "@lorahworld/common/Blocks";
import {
  BLOCK_FACE_TEXTURE_SIZE,
  TERRAIN_TEXTURE_RECIPES,
  renderSurfaceTexture,
  type IPixelImage,
  type ISurfaceTextureRecipe,
  type RGB,
} from "./pixel-textures";

/** The faces of a cube block that can carry their own texture. */
export const BLOCK_FACES = ["side", "top", "bottom"] as const;
export type BlockFace = (typeof BLOCK_FACES)[number];

/** Per-face recipes; a missing `bottom` uses the `top` recipe. */
export interface IBlockFaceTextureRecipes {
  readonly side: ISurfaceTextureRecipe;
  readonly top: ISurfaceTextureRecipe;
  readonly bottom?: ISurfaceTextureRecipe;
}

export type BlockFaceTextureRecipe =
  | ISurfaceTextureRecipe
  | IBlockFaceTextureRecipes;

export function isPerFaceRecipe(
  recipe: BlockFaceTextureRecipe,
): recipe is IBlockFaceTextureRecipes {
  return "side" in recipe;
}

interface ILogLook {
  readonly seed: number;
  /** Bark: the base colour, the darker stripes, and any flecks on it. */
  readonly bark: RGB;
  readonly bark_stripe: RGB;
  readonly bark_flecks?: readonly { chance: number; color: RGB }[];
  /** End grain: the pale wood and the darker growth rings. */
  readonly grain: RGB;
  readonly ring: RGB;
}

/** A log: bark stripes on the sides, growth rings inside a bark rim on the ends. */
function logRecipes(look: ILogLook): IBlockFaceTextureRecipes {
  return {
    side: {
      seed: look.seed,
      base: look.bark,
      contrast: 0.12,
      bark: { color: look.bark_stripe, period: 4 },
      flecks: look.bark_flecks,
    },
    top: {
      seed: (look.seed ^ 0x7ab1e) >>> 0,
      base: look.grain,
      contrast: 0.08,
      rings: { color: look.ring, spacing: 3, wobble: 0.6, rim: look.bark_stripe },
    },
  };
}

export const BLOCK_FACE_TEXTURE_RECIPES: Partial<
  Record<BlockType, BlockFaceTextureRecipe>
> = {
  DIRT: TERRAIN_TEXTURE_RECIPES.DIRT,
  SAND: TERRAIN_TEXTURE_RECIPES.SAND,
  STONE: TERRAIN_TEXTURE_RECIPES.STONE,
  SNOW: TERRAIN_TEXTURE_RECIPES.SNOW,
  ICE: TERRAIN_TEXTURE_RECIPES.ICE,
  GRAVEL: TERRAIN_TEXTURE_RECIPES.GRAVEL,
  // The oak log: warm brown bark, honey-coloured end grain.
  WOOD_LOG: logRecipes({
    seed: 0x0b3c,
    bark: [110, 74, 36],
    bark_stripe: [78, 50, 22],
    bark_flecks: [{ chance: 0.03, color: [136, 96, 52] }],
    grain: [188, 148, 96],
    ring: [128, 92, 50],
  }),
  // The pine: dark, flaky, reddish bark around pale resinous wood.
  PINE_LOG: logRecipes({
    seed: 0x91e0,
    bark: [92, 58, 34],
    bark_stripe: [58, 36, 20],
    bark_flecks: [{ chance: 0.04, color: [122, 82, 50] }],
    grain: [206, 172, 120],
    ring: [150, 110, 66],
  }),
  // The acacia: grey bark, orange heartwood.
  ACACIA_LOG: logRecipes({
    seed: 0xaca0,
    bark: [104, 92, 78],
    bark_stripe: [70, 62, 52],
    bark_flecks: [{ chance: 0.03, color: [132, 120, 104] }],
    grain: [178, 104, 60],
    ring: [126, 66, 36],
  }),
  // The jungle giant: olive bark flecked with moss, tight rings.
  JUNGLE_LOG: logRecipes({
    seed: 0x1a9e,
    bark: [96, 78, 40],
    bark_stripe: [62, 50, 26],
    bark_flecks: [
      { chance: 0.05, color: [74, 116, 52] }, // moss
      { chance: 0.02, color: [128, 104, 58] },
    ],
    grain: [170, 132, 84],
    ring: [118, 88, 50],
  }),
  LEAVES: {
    seed: 0x1eaf,
    base: [46, 139, 61],
    contrast: 0.28,
    flecks: [
      { chance: 0.08, color: [22, 84, 34] }, // gaps between leaves
      { chance: 0.06, color: [96, 190, 92] }, // sunlit leaves
    ],
  },
  // Ribbed like bark, spined like nothing else: dark vertical grooves
  // between the ribs and pale spines flecked across the green on the
  // sides; on top, the pale flesh of a cut segment ringed by its skin.
  CACTUS: {
    side: {
      seed: 0xcac7,
      base: [72, 142, 58],
      contrast: 0.12,
      bark: { color: [40, 92, 34], period: 4 },
      flecks: [{ chance: 0.05, color: [226, 232, 190] }],
    },
    top: {
      seed: 0xcac8,
      base: [110, 170, 86],
      contrast: 0.08,
      rings: { color: [66, 126, 52], spacing: 5, wobble: 0.4, rim: [40, 92, 34] },
    },
  },
};

/** Whether a block's faces differ (a log), so it needs one material per face. */
export function hasPerFaceTextures(block_type: BlockType): boolean {
  const recipe = BLOCK_FACE_TEXTURE_RECIPES[block_type];
  return recipe !== undefined && isPerFaceRecipe(recipe);
}

/** The recipe of one face of a cube block, or null for untextured cubes. */
export function blockFaceTextureRecipe(
  block_type: BlockType,
  face: BlockFace,
): ISurfaceTextureRecipe | null {
  const recipe = BLOCK_FACE_TEXTURE_RECIPES[block_type];
  if (!recipe) {
    return null;
  }
  if (!isPerFaceRecipe(recipe)) {
    return recipe;
  }
  switch (face) {
    case "side":
      return recipe.side;
    case "top":
      return recipe.top;
    case "bottom":
      return recipe.bottom ?? recipe.top;
  }
}

/** The 1-unit texture of one face of a cube block, or null for untextured cubes. */
export function renderBlockFaceTexture(
  block_type: BlockType,
  face: BlockFace = "side",
): IPixelImage | null {
  const recipe = blockFaceTextureRecipe(block_type, face);
  if (!recipe) {
    return null;
  }
  return renderSurfaceTexture(recipe, BLOCK_FACE_TEXTURE_SIZE);
}
