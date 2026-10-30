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
// own recipes (in log-face-textures.ts and leaf-face-textures.ts), so a
// taiga reads dark and needled and a cherry grove pink from a distance.
// The crafting stations go further: furniture drawn over their wood
// (crafting-station-face-textures.ts), a workbench's tools, an alchemy
// table's jars.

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
import {
  CRAFTING_STATION_FACES,
  isPaintedBlockType,
  renderPaintedBlockFace,
} from "./crafting-station-face-textures";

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
    base: [176, 130, 80],
    contrast: 0.08,
    flecks: [
      { chance: 0.06, color: [196, 152, 98] }, // pale grain
      { chance: 0.05, color: [142, 102, 60] }, // dark grain
    ],
    bricks: { mortar: [92, 62, 36], course: 4, length: 16, shade: 0.08 },
  },
  // Still water: the sea's ripples and glints, deeper and greener — water
  // standing in a well's shade rather than open to the sky.
  STILL_WATER: {
    seed: 0x5e11,
    base: [46, 106, 138],
    contrast: 0.1,
    flecks: [{ chance: 0.025, color: [150, 206, 222] }], // glints
    cracks: { color: [84, 150, 176], width: 0.05 }, // ripples
  },
  // The crafting stations' wood, face by face; their furniture is drawn
  // over it by renderBlockFaceTexture (crafting-station-face-textures.ts).
  WORKBENCH: {
    side: CRAFTING_STATION_FACES.WORKBENCH.side.recipe,
    top: CRAFTING_STATION_FACES.WORKBENCH.top.recipe,
    bottom: CRAFTING_STATION_FACES.WORKBENCH.bottom.recipe,
  },
  ALCHEMY_TABLE: {
    side: CRAFTING_STATION_FACES.ALCHEMY_TABLE.side.recipe,
    top: CRAFTING_STATION_FACES.ALCHEMY_TABLE.top.recipe,
    bottom: CRAFTING_STATION_FACES.ALCHEMY_TABLE.bottom.recipe,
  },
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
  if (isPaintedBlockType(block_type)) {
    return renderPaintedBlockFace(CRAFTING_STATION_FACES[block_type][face], BLOCK_FACE_TEXTURE_SIZE);
  }
  const recipe = blockFaceTextureRecipe(block_type, face);
  if (!recipe) {
    return null;
  }
  return renderSurfaceTexture(recipe, BLOCK_FACE_TEXTURE_SIZE);
}
