// fence-sprites.ts
//
// The oak fence's hotbar icon (its item lives in the common package's
// masonry-item-types.ts beside the planks): a section of fence seen from
// the front — two capped posts, lit down their left edges and shadowed down
// their right, with the two rails running behind them and on out of the
// picture either side, each rail's top edge catching the light — in the
// colours the block's posts, caps and rails are painted in
// (`world/blocks/fence-block-appearance.ts`).

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const POSTS_ROW = "..Ppd......Ppd.." as const;
const RAIL_TOP_ROW = "RRPpdRRRRRRPpdRR" as const;
const RAIL_ROW = "rrPpdrrrrrrPpdrr" as const;
const RAIL_UNDER_ROW = "ssPpdssssssPpdss" as const;

const FENCE_SPRITE: readonly string[] = [
  "................",
  ".cCCCc....cCCCc.",
  POSTS_ROW,
  POSTS_ROW,
  RAIL_TOP_ROW,
  RAIL_ROW,
  RAIL_UNDER_ROW,
  POSTS_ROW,
  POSTS_ROW,
  RAIL_TOP_ROW,
  RAIL_ROW,
  RAIL_UNDER_ROW,
  POSTS_ROW,
  POSTS_ROW,
  POSTS_ROW,
  "..kkk......kkk..",
];

/** The fence's palette, matching its block's vertex colours. */
export const FENCE_PALETTE: SpritePalette = {
  c: [164, 116, 63, 255], // a post's cap
  C: [190, 142, 84, 255], // the cap's top, catching the light
  P: [162, 114, 68, 255], // a post's lit left edge
  p: [138, 94, 54, 255], // the post
  d: [104, 70, 40, 255], // its shadowed right edge
  R: [194, 150, 100, 255], // a rail's top edge, catching the light
  r: [166, 122, 74, 255], // the rail
  s: [122, 88, 52, 255], // its underside in shadow
  k: [74, 50, 30, 255], // a post's foot in the earth
};

/** The fence icons drawn as sprites, by item type id. */
export const FENCE_SPRITES = {
  oak_fence: (): IPixelImage => rasterizeSprite(FENCE_SPRITE, FENCE_PALETTE),
} as const;
