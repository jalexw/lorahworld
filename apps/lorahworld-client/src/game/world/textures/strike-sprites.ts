// strike-sprites.ts
//
// The icons of the melee strikes (see @lorahworld/common/Combat's
// MeleeStrike registry): a plain swing, the sword's slash and its three
// techniques, hand-drawn as 16×16 palette sprites in steel and rendered
// into public/strikes by `scripts/render-item-icons.ts`. The ability bar,
// the inventory's abilities panel and the wiki show them.

import type { MeleeStrikeId } from "@lorahworld/common/Combat";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const STEEL: SpritePalette = {
  o: [72, 78, 86, 255],
  m: [150, 156, 164, 255],
  l: [205, 211, 217, 255],
  w: [255, 255, 255, 255],
};

/** A crescent swoosh. */
const SWING: readonly string[] = [
  "................",
  "................",
  "................",
  "...........oo...",
  ".............oo.",
  "..............lo",
  "..............wl",
  ".............wwl",
  "............wwlo",
  "..........wwwlo.",
  ".......wwwwllo..",
  "..mmwwwwlllo....",
  "ommlllllmoo.....",
  ".oooooooo.......",
  "................",
  "................",
];

/** A clean diagonal cut. */
const SWORD_SLASH: readonly string[] = [
  "................",
  "...............o",
  "............mlw.",
  "...........mlwl.",
  "..........mlwlm.",
  ".........mlwlm..",
  "........mlwlm...",
  ".......mlwlm....",
  "......mlwlm.....",
  ".....mlwlm......",
  "....mlwlm.......",
  "...mlwlm........",
  "..mlwlm.........",
  "..lwlm..........",
  "..wlm...........",
  ".o..............",
];

/** The point driven straight ahead. */
const THRUST: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "ooooo...........",
  "................",
  "...........lw...",
  "..ooolllllllwww.",
  ".ommmmmmmmmmmwww",
  "..ooommmmmmmwww.",
  "...........lw...",
  "................",
  "ooooo...........",
  "................",
  "................",
  "................",
];

/** The blade brought down into the ground. */
const CRUSHING_BLOW: readonly string[] = [
  ".......oo.......",
  ".......mo.......",
  ".......mo.......",
  "....oooooooo....",
  ".......lm.......",
  "......wlmo......",
  "......wlmo......",
  "......wlmo......",
  "......wlmo......",
  "......wlmo......",
  ".......wm.......",
  "..l....w....l...",
  "...l.......l....",
  ".l...........l..",
  "oooooooooooooooo",
  "................",
];

/** A full circle of steel. */
const WHIRLWIND: readonly string[] = [
  "................",
  "...w............",
  "..wwll......l...",
  "...w........l...",
  "..l....mm....l..",
  "..l..mm..mm..l..",
  ".l..mm....mm..l.",
  ".l..m......m..l.",
  ".l..m......m..l.",
  ".l..mm....mm..l.",
  "..l..m...mm..l..",
  "..l.........ll..",
  "...ll.......l...",
  "....ll....ll....",
  "......llll......",
  "................",
];

export const STRIKE_ICON_SPRITES: Record<MeleeStrikeId, () => IPixelImage> = {
  swing: () => rasterizeSprite(SWING, STEEL),
  sword_slash: () => rasterizeSprite(SWORD_SLASH, STEEL),
  thrust: () => rasterizeSprite(THRUST, STEEL),
  crushing_blow: () => rasterizeSprite(CRUSHING_BLOW, STEEL),
  whirlwind: () => rasterizeSprite(WHIRLWIND, STEEL),
};
