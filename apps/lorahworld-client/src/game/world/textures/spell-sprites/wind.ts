// spell-sprites/wind.ts — the wind school's spell icons.

import { rasterizeSprite } from "../sprite-raster";
import { WIND, type SpellIconSprites } from "./shared";

/** A needle of air with the wind of its passing behind it. */
const ZEPHYR_DART: readonly string[] = [
  "................",
  "..............c.",
  ".............cl.",
  "............clm.",
  "...........clmo.",
  "..........clmo..",
  "......o..clmo...",
  ".....o..clmo....",
  "....o..clmo.....",
  ".......lmo..o...",
  "..o...lmo..o....",
  ".o...lmo..o.....",
  "o...lmo.........",
  "...lmo..........",
  "..lo............",
  "................",
];

/** Three gusts curling as they go. */
const GALE: readonly string[] = [
  "................",
  "..........lll...",
  ".mmmmmmmmm...l..",
  "..........ll.l..",
  "............l...",
  "................",
  "............lll.",
  "oommmmmmmmmm...l",
  "............ll.l",
  "..............l.",
  "................",
  "........lll.....",
  ".ommmmmm...l....",
  "........ll.l....",
  "..........l.....",
  "................",
];

/** A feather lifted on the air, the puffs of a step taken on nothing. */
const FEATHER_STEP: readonly string[] = [
  "..............c.",
  "............lclm",
  "...........lmcmo",
  "..........lmcmmo",
  ".........lmcmm..",
  "........lmcmmo..",
  ".......lmcmmo...",
  ".......mcmmo....",
  ".....lmcmmo.....",
  ".....mcmoo......",
  "....lcmo........",
  "....co..........",
  "...c............",
  "..o....oo.......",
  ".oo...ommo..oo..",
  "oommoommmmoommo.",
];

/** Waldgose: a tornado funnel tearing up the ground under it. */
const WALDGOSE: readonly string[] = [
  "................",
  ".oooooooooooooo.",
  "ommmllllllmmmmmo",
  ".ommmmmmmmmlllo.",
  "..olllmmmmmmmo..",
  "l..ommmmllllo...",
  "...olllmmmmmo..l",
  "....ommmlllo....",
  ".l...ollmmmo....",
  ".....ommllo..o..",
  "......olmmo.....",
  "...o..omlo......",
  ".......olo...l..",
  "......olo.......",
  ".....omo..o.....",
  "..o.olo.........",
];

export const WIND_SPELL_ICONS: SpellIconSprites = {
  zephyr_dart: () => rasterizeSprite(ZEPHYR_DART, WIND),
  gale: () => rasterizeSprite(GALE, WIND),
  feather_step: () => rasterizeSprite(FEATHER_STEP, WIND),
  waldgose: () => rasterizeSprite(WALDGOSE, WIND),
};
