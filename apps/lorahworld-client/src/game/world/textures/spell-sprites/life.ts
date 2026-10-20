// spell-sprites/life.ts — the life school's spell icons.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { LIFE, type SpellIconSprites } from "./shared";

/** A heart ringed with the sparkles of slow healing. */
const RENEWAL: readonly string[] = [
  "................",
  ".......yy.......",
  "................",
  "...y........y...",
  "................",
  ".....oo.oo......",
  "....olcommo.....",
  ".y..olmmmmo...y.",
  "....ommmmmo.....",
  ".....ommmo......",
  "......omo.......",
  ".......o........",
  "..y.........y...",
  "................",
  ".......yy.......",
  "................",
];

/** Three healing orbs sent out in a fan. */
const HEALING_WAVE: readonly string[] = [
  "................",
  "................",
  "......ooo.......",
  ".....oclmo......",
  ".....olmmo......",
  ".....ommmo......",
  "......ooo.......",
  "................",
  ".ooo.......ooo..",
  "oclmo......oclmo",
  "olmmo..y...olmmo",
  "ommmo.yyy..ommmo",
  ".ooo...y....ooo.",
  "................",
  "................",
  "................",
];

/** A meadow of flowers springing up under a sparkle of life. */
const FLOWER_FIELD: readonly string[] = [
  "................",
  "...y.......l....",
  "..........lcl...",
  ".....r.....l....",
  "....rYr.........",
  ".....r....p.....",
  "..b..o...pYp....",
  ".bYb.o....p..w..",
  "..b..o....o.wYw.",
  "..o..o..y.o..w..",
  "..o..o.yYy.o.o..",
  "..o..o..y..o.o..",
  "..o..o..o..o.o..",
  ".mo.mom.om.om.m.",
  "mmmmmmmmmmmmmmmm",
  "oooooooooooooooo",
];

/** The flower field's blooms over the life palette. */
const MEADOW: SpritePalette = {
  ...LIFE,
  r: [226, 48, 30, 255],
  b: [88, 118, 226, 255],
  p: [240, 120, 190, 255],
  w: [242, 240, 232, 255],
  Y: [244, 160, 40, 255],
};

/** A cross of light standing in a glowing ring on the ground. */
const SANCTUARY: readonly string[] = [
  "..y...oooo...y..",
  "......olco......",
  "......olco......",
  "..ooooolcooooo..",
  "..ollllccllllo..",
  "..ommmmccmmmmo..",
  "..ooooomcooooo..",
  "y.....omco.....y",
  "......omco......",
  "......omco......",
  "...lllomcolll...",
  ".ll...omco...ll.",
  "lc...oommoo...cl",
  ".lc..........cl.",
  "..llccccccccll..",
  "....llllllll....",
];

export const LIFE_SPELL_ICONS: SpellIconSprites = {
  renewal: () => rasterizeSprite(RENEWAL, LIFE),
  healing_wave: () => rasterizeSprite(HEALING_WAVE, LIFE),
  flower_field: () => rasterizeSprite(FLOWER_FIELD, MEADOW),
  sanctuary: () => rasterizeSprite(SANCTUARY, LIFE),
};
