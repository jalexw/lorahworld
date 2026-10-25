// nest-sprites.ts
//
// The bird's nest's hotbar icon (see @lorahworld/common/Blocks'
// `bird-nest-block-types.ts`), hand-drawn as a 16×16 palette sprite like
// the farming kit: the woven bowl seen from a little above, its mossy
// hollow inside a straw rim and a couple of sticks poking out. The
// palette matches the block's own colours (`world/blocks/nest-block-appearance.ts`),
// so the nest in hand and in a tree looks like its icon.

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const BIRD_NEST_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".s............s.",
  "..s.tttttttt.s..",
  "...ttMMMMMMtt...",
  "..tlMmmmmmmMlt..",
  ".dtlMmmmmmmMltd.",
  ".dlttMMMMMMttld.",
  ".dldldldldldldl.",
  "..lldllddlldll..",
  "..dldldldldldl..",
  "...lddlldddll...",
  "....dlldlldl....",
  "......dddd......",
  "................",
];

export const BIRD_NEST_PALETTE: SpritePalette = {
  d: [90, 61, 34, 255], // dark twigs
  l: [138, 100, 60, 255], // light twigs
  t: [180, 146, 90, 255], // the straw rim
  m: [95, 122, 54, 255], // the moss lining
  M: [66, 88, 38, 255], // moss in the hollow's shadow
  s: [110, 76, 42, 255], // a stick poking out
};

/** The birds' items' icons, by item type id. */
export const NEST_SPRITES = {
  bird_nest: (): IPixelImage => rasterizeSprite(BIRD_NEST_SPRITE, BIRD_NEST_PALETTE),
} as const;
