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

/** Chain Lightning: a bolt leaping between three struck foes. */
const CHAIN_LIGHTNING: readonly string[] = [
  ".ooo............",
  "ocllo...........",
  "olclo...........",
  ".oolm...........",
  "....lm..........",
  ".....lmm........",
  "........mml.ooo.",
  "...........lolco",
  "...........ocllo",
  "............ooo.",
  "...........ml...",
  ".........ml.....",
  "..ooo..ml.......",
  ".olcllm.........",
  ".ollco..........",
  "..ooo...........",
];

/** Repulse: rings of air bursting out from a point. */
const REPULSE: readonly string[] = [
  "................",
  "..l..........l..",
  ".l..o......o..l.",
  "l..o........o..l",
  "l.o...mmmm...o.l",
  "..o..m.ll.m..o..",
  ".o..m.lccl.m..o.",
  ".o..m.lccl.m..o.",
  ".o..m.lccl.m..o.",
  ".o..m.lccl.m..o.",
  "..o..m.ll.m..o..",
  "l.o...mmmm...o.l",
  "l..o........o..l",
  ".l..o......o..l.",
  "..l..........l..",
  "................",
];

/** Storm Step: the caster dashing forward as wind, a cut left in the air ahead. */
const STORM_STEP: readonly string[] = [
  "................",
  "..........oo....",
  "..........oo....",
  ".........oo.....",
  "mmmmm...ooo..o..",
  "......oooo.oo.l.",
  ".....o.oo.....cl",
  "llllll.oo......c",
  ".......oooo....c",
  "...oo.o...o...cl",
  "mm...oo...o..cl.",
  "..........oo....",
  "..mmmmm.........",
  "................",
  "................",
  "................",
];

export const WIND_SPELL_ICONS: SpellIconSprites = {
  zephyr_dart: () => rasterizeSprite(ZEPHYR_DART, WIND),
  gale: () => rasterizeSprite(GALE, WIND),
  feather_step: () => rasterizeSprite(FEATHER_STEP, WIND),
  waldgose: () => rasterizeSprite(WALDGOSE, WIND),
  chain_lightning: () => rasterizeSprite(CHAIN_LIGHTNING, WIND),
  repulse: () => rasterizeSprite(REPULSE, WIND),
  storm_step: () => rasterizeSprite(STORM_STEP, WIND),
};
