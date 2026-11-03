// stone-pickaxe-sprite.ts
//
// The stone pickaxe item icon: a wooden haft rising diagonally like the
// axe's, a pointed flint head lashed crosswise over its top — one pick
// curving down to the left, the other to the right — in the tools'
// palette (the axe's, stone-axe-sprite.ts) shared with the held model.

import type { IPixelImage } from "./pixel-image";
import { rasterizeSprite } from "../sprite-raster";

const STONE_PICKAXE_SPRITE: readonly string[] = [
  "................",
  "......hhhs......",
  "....hhsssLLs....",
  "...hs...lLsLs...",
  "..hs...lwl..Ls..",
  "..s...lwl....Ls.",
  ".s...dwl......L.",
  ".....dw.........",
  "....dw..........",
  "....dw..........",
  "...dw...........",
  "...dw...........",
  "..dw............",
  "..dw............",
  "..d.............",
  "................",
];

export function renderStonePickaxeSprite(): IPixelImage {
  return rasterizeSprite(STONE_PICKAXE_SPRITE, {
    w: [138, 90, 43, 255], // haft
    d: [107, 68, 32, 255], // haft, shaded side
    l: [92, 74, 46, 255], // lashing
    s: [138, 133, 128, 255], // flint
    L: [104, 100, 96, 255], // flint, shaded
    h: [172, 168, 162, 255], // the chipped points, catching the light
  });
}
