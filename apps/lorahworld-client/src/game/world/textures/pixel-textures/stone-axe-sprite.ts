// stone-axe-sprite.ts
//
// The stone axe item icon: a wooden haft rising diagonally with a chipped
// flint head lashed to its top, edge facing right. Drawn here (rather than
// as a checked-in PNG) so the icon shares the tools' palette with the
// held-item model.

import type { IPixelImage } from "./pixel-image";
import { rasterizeSprite } from "../sprite-raster";

const STONE_AXE_SPRITE: readonly string[] = [
  "................",
  "................",
  "........sshh....",
  ".......ssshhh...",
  ".......sLsshh...",
  "......lLLsshh...",
  "......lwlsshh...",
  ".....lwwlssh....",
  ".....wwl..ss....",
  "....dww.........",
  "....dw..........",
  "...dw...........",
  "...dw...........",
  "..dw............",
  "..d.............",
  "................",
];

export function renderStoneAxeSprite(): IPixelImage {
  return rasterizeSprite(STONE_AXE_SPRITE, {
    w: [138, 90, 43, 255], // haft
    d: [107, 68, 32, 255], // haft, shaded side
    l: [92, 74, 46, 255], // lashing
    s: [138, 133, 128, 255], // flint
    L: [104, 100, 96, 255], // flint, shaded
    h: [172, 168, 162, 255], // the chipped edge
  });
}
