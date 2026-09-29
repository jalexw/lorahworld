// block-face-textures.ts
//
// The pixel-art recipes of the cube blocks' faces. Most cubes are the same
// material all round (a dirt block is the dirt terrain recipe on every
// face), but a block may give its `top`, `bottom` and `side` faces
// different recipes: a log shows bark on its sides and growth rings at its
// cut ends, a cactus its ribbed skin on the sides and its flesh on top, a
// sandstone block its bedding on the sides and its smooth face on top. The
// renderer draws such a block with one material per face group of the box
// geometry (see `blocks/block-appearance.ts`), so the same block placed
// any way up reads correctly. Every tree kind's log and canopy get their
// own recipes here, so a taiga reads dark and needled and a cherry grove
// pink from a distance.

import type { BlockType, LeafBlockType } from "@lorahworld/common/Blocks";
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

interface ILeafLook {
  readonly seed: number;
  /** The foliage colour, the shaded gaps between leaves, and the sunlit tips. */
  readonly base: RGB;
  readonly shade: RGB;
  readonly light: RGB;
}

/** A canopy block: mottled foliage with dark gaps and sunlit flecks. */
function leafRecipe(look: ILeafLook): ISurfaceTextureRecipe {
  return {
    seed: look.seed,
    base: look.base,
    contrast: 0.28,
    flecks: [
      { chance: 0.08, color: look.shade },
      { chance: 0.06, color: look.light },
    ],
  };
}

const LEAF_RECIPES: Record<LeafBlockType, ISurfaceTextureRecipe> = {
  // The oak's leaves, as they have always been.
  LEAVES: leafRecipe({
    seed: 0x1eaf,
    base: [46, 139, 61],
    shade: [22, 84, 34],
    light: [96, 190, 92],
  }),
  // Pine needles: dark, blue-tinged green.
  PINE_LEAVES: leafRecipe({
    seed: 0x91ee,
    base: [38, 96, 62],
    shade: [18, 54, 36],
    light: [72, 138, 94],
  }),
  // Acacia: small olive leaves, sun-bleached.
  ACACIA_LEAVES: leafRecipe({
    seed: 0xaca1,
    base: [112, 142, 54],
    shade: [66, 90, 30],
    light: [166, 190, 92],
  }),
  // Jungle: lush, saturated, broad leaves.
  JUNGLE_LEAVES: leafRecipe({
    seed: 0x1a9f,
    base: [40, 150, 52],
    shade: [16, 88, 30],
    light: [110, 210, 96],
  }),
  // Cherry blossom: pink petals over a deeper rose.
  CHERRY_LEAVES: leafRecipe({
    seed: 0xc4e2,
    base: [236, 158, 190],
    shade: [196, 102, 146],
    light: [252, 214, 230],
  }),
  // Birch: small, bright yellow-green leaves.
  BIRCH_LEAVES: leafRecipe({
    seed: 0xb1c4,
    base: [104, 164, 58],
    shade: [58, 108, 30],
    light: [168, 206, 92],
  }),
};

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
  // The cherry: glossy dark bark banded with pale lenticels, rosy heartwood.
  CHERRY_LOG: logRecipes({
    seed: 0xc4e1,
    bark: [78, 48, 44],
    bark_stripe: [50, 30, 28],
    bark_flecks: [{ chance: 0.05, color: [150, 118, 104] }],
    grain: [206, 150, 136],
    ring: [150, 92, 84],
  }),
  // The dead log: bleached grey bark, dry grey wood, faint rings.
  DEAD_LOG: logRecipes({
    seed: 0xdead,
    bark: [118, 112, 104],
    bark_stripe: [78, 72, 66],
    bark_flecks: [{ chance: 0.04, color: [150, 144, 136] }],
    grain: [176, 168, 156],
    ring: [128, 120, 110],
  }),
  // The birch: papery white bark scored with black, pale cream wood.
  BIRCH_LOG: logRecipes({
    seed: 0xb1c3,
    bark: [218, 214, 202],
    bark_stripe: [180, 174, 164],
    bark_flecks: [
      { chance: 0.09, color: [44, 40, 38] }, // the black scores
      { chance: 0.03, color: [150, 142, 132] },
    ],
    grain: [224, 208, 172],
    ring: [180, 158, 118],
  }),
  ...LEAF_RECIPES,
  // Mossy stone: the stone's grey, green moss speckled over it and
  // creeping along its seams.
  MOSSY_STONE: {
    seed: 0x5055,
    base: [120, 124, 112],
    contrast: 0.2,
    flecks: [
      { chance: 0.16, color: [74, 118, 48] }, // moss
      { chance: 0.08, color: [104, 150, 62] }, // sunlit moss
      { chance: 0.03, color: [150, 146, 140] }, // bare stone
    ],
    cracks: { color: [62, 96, 44], width: 0.05 },
  },
  // Sandstone: warm, sandy rock laid down in beds — meandering darker
  // bands on the sides, the smooth face of a bed on top.
  SANDSTONE: {
    side: {
      seed: 0x5a57,
      base: [218, 192, 132],
      contrast: 0.1,
      strata: { color: [182, 150, 96], period: 4 },
      flecks: [{ chance: 0.04, color: [238, 218, 166] }],
    },
    top: {
      seed: 0x5a58,
      base: [226, 202, 144],
      contrast: 0.08,
      flecks: [
        { chance: 0.05, color: [240, 222, 172] },
        { chance: 0.03, color: [194, 166, 110] },
      ],
    },
  },
  // The wizard totem: dark violet stone, its carved runes picked out where
  // the noise seams run (drawn as bright "cracks") and the odd glinting
  // fleck; on top, the crystal the pole is capped with — a brighter
  // violet with pale glints. Both glow in the dark (see block-appearance.ts).
  WIZARD_TOTEM: {
    side: {
      seed: 0x7e73,
      base: [62, 42, 90],
      contrast: 0.16,
      cracks: { color: [196, 120, 255], width: 0.035 },
      flecks: [
        { chance: 0.03, color: [150, 96, 210] },
        { chance: 0.02, color: [34, 22, 52] },
      ],
    },
    top: {
      seed: 0x7e74,
      base: [150, 92, 220],
      contrast: 0.2,
      flecks: [
        { chance: 0.06, color: [236, 210, 255] },
        { chance: 0.04, color: [92, 52, 150] },
      ],
      cracks: { color: [236, 210, 255], width: 0.03 },
    },
  },
  // Tilled soil: dark, turned earth in furrows on top (its thin slab's
  // edges show plain dirt). See @lorahworld/common/Farming.
  TILLED_SOIL: {
    side: TERRAIN_TEXTURE_RECIPES.DIRT,
    top: {
      seed: 0x7111,
      base: [98, 64, 38],
      contrast: 0.16,
      strata: { color: [58, 36, 20], period: 4 },
      flecks: [
        { chance: 0.05, color: [132, 92, 56] }, // clods catching the light
        { chance: 0.04, color: [70, 44, 24] },
      ],
    },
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
