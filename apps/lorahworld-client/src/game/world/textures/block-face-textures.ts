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
// any way up reads correctly. An orientable cube may give its front and back
// an `end` face of their own (a woodpile's cut ends; its other sides are bark). Every tree kind's log and canopy get their
// own recipes (in log-face-textures.ts and leaf-face-textures.ts), so a
// taiga reads dark and needled and a cherry grove pink from a distance.
// The painted blocks go further: furniture drawn over their ground
// (painted-block-faces.ts) — a workbench's tools, an alchemy table's jars,
// a bookshelf's books, a hay bale's twine, a woven rug's heart, a timber
// frame's beams, a barrel's hoops, a chiseled rosette, an arrow slit.

import type { BlockType } from "@lorahworld/common/Blocks";
import {
  BLOCK_FACE_TEXTURE_SIZE,
  TERRAIN_TEXTURE_RECIPES,
  renderSurfaceTexture,
  type IPixelImage,
  type ISurfaceTextureRecipe,
} from "./pixel-textures";
import { LOG_FACE_TEXTURE_RECIPES } from "./log-face-textures";
import { LEAF_FACE_TEXTURE_RECIPES } from "./leaf-face-textures";
import { DUNGEON_FACE_TEXTURE_RECIPES } from "./dungeon-face-textures";
import { MASONRY_FACE_TEXTURE_RECIPES } from "./masonry-face-textures";
import { COTTAGE_FACE_TEXTURE_RECIPES } from "./cottage-face-textures";
import { VILLAGE_FACE_TEXTURE_RECIPES } from "./village-face-textures";
import { FORTRESS_FACE_TEXTURE_RECIPES } from "./fortress-face-textures";
import { YARD_FACE_TEXTURE_RECIPES } from "./yard-face-textures";
import { renderPaintedBlockFace } from "./painted-block-face";
import {
  PAINTED_BLOCK_FACES,
  getPaintedBlockFaces,
  isPaintedBlockType,
} from "./painted-block-faces";

/**
 * The faces of a cube block that can carry their own texture: `end` is its
 * front and back — the side it faces and the one behind — and `side` the
 * other two (all four, for a block with no `end` of its own).
 */
export const BLOCK_FACES = ["side", "top", "bottom", "end"] as const;
export type BlockFace = (typeof BLOCK_FACES)[number];

/** Per-face recipes; a missing `bottom` uses the `top` recipe, a missing `end` the `side`. */
export interface IBlockFaceTextureRecipes {
  readonly side: ISurfaceTextureRecipe;
  readonly top: ISurfaceTextureRecipe;
  readonly bottom?: ISurfaceTextureRecipe;
  readonly end?: ISurfaceTextureRecipe;
}

export type BlockFaceTextureRecipe =
  | ISurfaceTextureRecipe
  | IBlockFaceTextureRecipes;

export function isPerFaceRecipe(
  recipe: BlockFaceTextureRecipe,
): recipe is IBlockFaceTextureRecipes {
  return "side" in recipe;
}

export const BLOCK_FACE_TEXTURE_RECIPES: Partial<
  Record<BlockType, BlockFaceTextureRecipe>
> = {
  DIRT: TERRAIN_TEXTURE_RECIPES.DIRT,
  // A sod of turf: the meadow's grass on top, earth below and round the sides
  GRASS_BLOCK: {
    side: TERRAIN_TEXTURE_RECIPES.DIRT,
    top: TERRAIN_TEXTURE_RECIPES.GRASS,
    bottom: TERRAIN_TEXTURE_RECIPES.DIRT,
  },
  SAND: TERRAIN_TEXTURE_RECIPES.SAND,
  STONE: TERRAIN_TEXTURE_RECIPES.STONE,
  SNOW: TERRAIN_TEXTURE_RECIPES.SNOW,
  ICE: TERRAIN_TEXTURE_RECIPES.ICE,
  GRAVEL: TERRAIN_TEXTURE_RECIPES.GRAVEL,
  // Every tree kind's log (log-face-textures.ts) and canopy
  // (leaf-face-textures.ts).
  ...LOG_FACE_TEXTURE_RECIPES,
  ...LEAF_FACE_TEXTURE_RECIPES,
  // The dungeons' walls and the rift stone (dungeon-face-textures.ts).
  ...DUNGEON_FACE_TEXTURE_RECIPES,
  // Stone bricks and cobblestone (masonry-face-textures.ts).
  ...MASONRY_FACE_TEXTURE_RECIPES,
  // Oak planks: honey-brown boards four pixels wide laid in staggered
  // rows, a dark seam between each, the grain flecked along them — the
  // brick layer's courses doing a carpenter's work.
  OAK_PLANKS: {
    seed: 0x0a4b,
    base: [196, 150, 98],
    contrast: 0.08,
    flecks: [
      { chance: 0.06, color: [216, 174, 122] }, // pale grain
      { chance: 0.05, color: [160, 118, 74] }, // dark grain
    ],
    bricks: { mortar: [124, 86, 54], course: 4, length: 16, shade: 0.08 },
  },
  // Still water: the sea's ripples and glints, deeper and greener — water
  // standing in a well's shade rather than open to the sky.
  STILL_WATER: {
    seed: 0x5e11,
    base: [58, 124, 154],
    contrast: 0.1,
    flecks: [{ chance: 0.025, color: [164, 216, 230] }], // glints
    cracks: { color: [100, 166, 190], width: 0.05 }, // ripples
  },
  // The painted blocks' grounds, face by face — the crafting stations, the
  // hay bale, the bookshelf, the woven rug; their furniture is drawn over
  // them by renderBlockFaceTexture (painted-block-faces.ts).
  ...Object.fromEntries(
    Object.entries(PAINTED_BLOCK_FACES).map(([block_type, faces]) => [
      block_type,
      { side: faces.side.recipe, top: faces.top.recipe, bottom: faces.bottom.recipe, end: faces.end?.recipe },
    ]),
  ),
  // Cherry and birch planks (cottage-face-textures.ts).
  ...COTTAGE_FACE_TEXTURE_RECIPES,
  // Pine planks, thatch, clay bricks and plaster (village-face-textures.ts).
  ...VILLAGE_FACE_TEXTURE_RECIPES,
  // Mossy and cracked stone bricks (fortress-face-textures.ts).
  ...FORTRESS_FACE_TEXTURE_RECIPES,
  // The hedge (yard-face-textures.ts).
  ...YARD_FACE_TEXTURE_RECIPES,
  // Mossy stone: the stone's grey, green moss speckled over it and
  // creeping along its seams.
  MOSSY_STONE: {
    seed: 0x5055,
    base: [138, 140, 130],
    contrast: 0.14,
    flecks: [
      { chance: 0.18, color: [92, 144, 66] }, // moss
      { chance: 0.08, color: [130, 180, 86] }, // sunlit moss
      { chance: 0.03, color: [168, 164, 160] }, // bare stone
    ],
    cracks: { color: [80, 124, 60], width: 0.05 },
  },
  // Sandstone: warm, sandy rock laid down in beds — meandering darker
  // bands on the sides, the smooth face of a bed on top.
  SANDSTONE: {
    side: {
      seed: 0x5a57,
      base: [232, 206, 150],
      contrast: 0.08,
      strata: { color: [200, 168, 114], period: 4 },
      flecks: [{ chance: 0.04, color: [246, 228, 184] }],
    },
    top: {
      seed: 0x5a58,
      base: [238, 214, 162],
      contrast: 0.07,
      flecks: [
        { chance: 0.05, color: [248, 232, 188] },
        { chance: 0.03, color: [210, 182, 128] },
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
      base: [122, 82, 52],
      contrast: 0.12,
      strata: { color: [84, 54, 34], period: 4 },
      flecks: [
        { chance: 0.05, color: [154, 112, 76] }, // clods catching the light
        { chance: 0.04, color: [96, 62, 40] },
      ],
    },
  },
  // Ribbed like bark, spined like nothing else: dark vertical grooves
  // between the ribs and pale spines flecked across the green on the
  // sides; on top, the pale flesh of a cut segment ringed by its skin.
  CACTUS: {
    side: {
      seed: 0xcac7,
      base: [96, 162, 76],
      contrast: 0.1,
      bark: { color: [62, 118, 54], period: 4 },
      flecks: [{ chance: 0.05, color: [238, 240, 204] }],
    },
    top: {
      seed: 0xcac8,
      base: [140, 192, 108],
      contrast: 0.07,
      rings: { color: [96, 154, 76], spacing: 5, wobble: 0.4, rim: [62, 118, 54] },
    },
  },
};

/** Whether a block's faces differ (a log), so it needs one material per face. */
export function hasPerFaceTextures(block_type: BlockType): boolean {
  const recipe = BLOCK_FACE_TEXTURE_RECIPES[block_type];
  return recipe !== undefined && isPerFaceRecipe(recipe);
}

/** Whether a block's front and back look unlike its other two sides (a woodpile). */
export function hasEndFaceTexture(block_type: BlockType): boolean {
  const recipe = BLOCK_FACE_TEXTURE_RECIPES[block_type];
  return recipe !== undefined && isPerFaceRecipe(recipe) && recipe.end !== undefined;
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
    case "end":
      return recipe.end ?? recipe.side;
  }
}

/** The 1-unit texture of one face of a cube block, or null for untextured cubes. */
export function renderBlockFaceTexture(
  block_type: BlockType,
  face: BlockFace = "side",
): IPixelImage | null {
  if (isPaintedBlockType(block_type)) {
    const faces = getPaintedBlockFaces(block_type);
    return renderPaintedBlockFace(faces[face] ?? faces.side, BLOCK_FACE_TEXTURE_SIZE);
  }
  const recipe = blockFaceTextureRecipe(block_type, face);
  if (!recipe) {
    return null;
  }
  return renderSurfaceTexture(recipe, BLOCK_FACE_TEXTURE_SIZE);
}
