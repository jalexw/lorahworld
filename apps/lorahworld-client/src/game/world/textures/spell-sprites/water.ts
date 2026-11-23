// spell-sprites/water.ts — the water school's spell icons.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { WATER, type SpellIconSprites } from "./shared";

/** A thin jet of water with a droplet at its head. */
const WATER_JET: readonly string[] = [
  "................",
  "...........ooo..",
  "..........ollmo.",
  "..........olcmo.",
  ".........olmmo..",
  "........olmoo...",
  ".......olmo.....",
  "......olmo......",
  ".....olmo.......",
  "....olmo........",
  "...olmo.........",
  "..olmo..........",
  ".olmo...........",
  ".lmo............",
  "..l..l..........",
  "l...............",
];

/** Bubbles of every size. */
const BUBBLE_BARRAGE: readonly string[] = [
  "................",
  "..oooo..........",
  ".ommmmo.........",
  "omcmmmmo..ooo...",
  "omcmmmmo.omcmo..",
  "ommmmmmo.ommmo..",
  ".ommmmo...ooo...",
  "..oooo.......oo.",
  "............ocmo",
  "....ooo.....ommo",
  "...ocmmo.....oo.",
  "...ommmo........",
  "....ooo....o....",
  "..........omo...",
  "...........o....",
  "................",
];

/** A boot planted on the water, the surface rippling round its sole. */
export const WATER_WALKING: readonly string[] = [
  "................",
  "................",
  ".....kkkkk......",
  ".....kBBbk......",
  "......kBbk......",
  "......kBbk......",
  "......kBbk......",
  "......kBbbk.....",
  "......kBbbbkk...",
  "......kBbbbbbk..",
  "......kbbbbbbbk.",
  ".l....kkkkkkkkk.",
  "mml.lcccccccl.lm",
  "mmmlmmmmmmmmlmmm",
  "mmmmmmlmmmmmmmmm",
  "oooooooooooooooo",
];

/** The water palette with a leather boot standing on it. */
export const WALKED_WATER: SpritePalette = {
  ...WATER,
  k: [60, 38, 22, 255],
  b: [130, 86, 48, 255],
  B: [176, 124, 74, 255],
};

/** A whirlpool seen from above, foam spiralling into a dark eye. */
const MAELSTROM: readonly string[] = [
  "................",
  ".....oooooo.....",
  "...oommccllloo..",
  "..ommmmmmmmllo..",
  ".ommmmllllmmlmo.",
  ".ommmlmmmmlmmlo.",
  "ommmlmmllmmlmlmo",
  "ommlmmlddlmlmlmo",
  "ommlmmlddmmlmlmo",
  "ommlmmmllmlmlmmo",
  ".ommlmmmmlmlmmo.",
  ".ommmlllmllmmmo.",
  "..ommmllllmmmo..",
  "...oommmmmmoo...",
  ".....oooooo.....",
  "................",
];

/** The deep water at the whirlpool's eye. */
const DEEP: SpritePalette = {
  ...WATER,
  d: [10, 40, 110, 255],
};

/** Tidal Wave: a tall wave curling over, foam riding its lip. */
const TIDAL_WAVE: readonly string[] = [
  "................",
  ".......ooooo....",
  ".....oollcccoo..",
  "....olmmmllccco.",
  "...olmmoooolllco",
  "..olmmo....omlco",
  "..olmo.......oco",
  ".olmo.....c...o.",
  ".olmo...........",
  "olmmo...........",
  "olmmo........c..",
  "ommmmo..........",
  "ommmmmoo....c...",
  "ommmmmmmoooo....",
  "mmllmmmmmmmmmooo",
  "oooooooooooooooo",
];

export const WATER_SPELL_ICONS: SpellIconSprites = {
  water_jet: () => rasterizeSprite(WATER_JET, WATER),
  bubble_barrage: () => rasterizeSprite(BUBBLE_BARRAGE, WATER),
  water_walking: () => rasterizeSprite(WATER_WALKING, WALKED_WATER),
  maelstrom: () => rasterizeSprite(MAELSTROM, DEEP),
  tidal_wave: () => rasterizeSprite(TIDAL_WAVE, WATER),
};
