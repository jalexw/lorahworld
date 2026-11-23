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

/** Life Drain: a crimson heart, the life in it spiralling out. */
const LIFE_DRAIN: readonly string[] = [
  "................",
  "..ddd......ddd..",
  ".drrrd....drrrd.",
  "drpprrd..drrpprd",
  "drprrrrddrrrrprd",
  "drrrrrrmlrrrrrrd",
  "drrrrrmrrcrrrrrd",
  ".drrrrlrmlrrrrd.",
  "..drrrrlcrrrrd..",
  "...drrrrrrrrd...",
  "....drrrrrrd....",
  ".....drrrrd.....",
  "......drrd......",
  ".....m.dd.m.....",
  "...ml......lm...",
  "..l..........l..",
];

/** Life's greens round a heart's crimson. */
const DRAIN: SpritePalette = {
  ...LIFE,
  d: [110, 14, 40, 255],
  r: [200, 38, 79, 255],
  p: [255, 160, 185, 255],
};

/** Verdant Growth: a seedling shooting up out of the soil, sparkling. */
const VERDANT_GROWTH: readonly string[] = [
  "................",
  "..c.....oo......",
  ".clc...omlo.....",
  "..c...omllo..c..",
  "......omlo..clc.",
  ".oo...oml....c..",
  "omlo...om.......",
  "omllo..om..oo...",
  ".omllo.om.omlo..",
  "..omllomomllo...",
  "...oommmmoo.....",
  ".......om.......",
  ".......om.......",
  "..kkkkkkkkkkkk..",
  ".bbbbkbbbbbkbbb.",
  "bbbbbbbbbbbbbbbb",
];

/** Life's greens over tilled earth. */
const SOIL: SpritePalette = {
  ...LIFE,
  k: [150, 108, 62, 255],
  b: [110, 78, 44, 255],
};

/** Entangling Roots: roots bursting out of the soil, their tips coiling round. */
const ENTANGLING_ROOTS: readonly string[] = [
  "................",
  ".........Rr.....",
  "........R..r....",
  "........R.rr....",
  ".......Rr.......",
  "..Rr...Rr...Rr..",
  ".R..r.Rr.o.R..r.",
  ".R.Rr.Rrm..Rr.r.",
  "...Rr..Rr..Rr...",
  "..Rr.o.Rr.o.Rr..",
  "..Rrm.Rrr..mRr..",
  ".Rrr..Rrr...Rrr.",
  "Rrrr..Rrrr..Rrrr",
  "kRrkkkRrrkkkkRrk",
  "bbbbkbbbbbbbkbbb",
  "bbbbbbbbbbbbbbbb",
];

/** Gnarled roots over dark soil. */
const ROOTS: SpritePalette = {
  ...LIFE,
  R: [92, 60, 32, 255],
  r: [168, 118, 66, 255],
  k: [120, 86, 50, 255],
  b: [84, 60, 36, 255],
};

/** Sacred Grove: a blossoming tree standing in a ring of healing light. */
const SACRED_GROVE: readonly string[] = [
  "..y.....p....y..",
  "......oooo......",
  "....oompmmoo....",
  "...ompPpmmpmo...",
  "..ommpmmmpPpmo..",
  "..opPpmmmmpmmo..",
  "..ommpmmpmmmmo..",
  "...ommmpPpmmo...",
  "....oommpmoo....",
  "......otto......",
  "y.....otto.....y",
  "...lll.tt.lll...",
  ".ll..p.tt....ll.",
  "lc....ottto...cl",
  ".lc..........cl.",
  "..llccccccccll..",
];

/** Blossom pinks and a bark-brown trunk among life's greens. */
const BLOSSOM: SpritePalette = {
  ...LIFE,
  t: [122, 84, 46, 255],
  p: [240, 140, 190, 255],
  P: [255, 214, 232, 255],
};

export const LIFE_SPELL_ICONS: SpellIconSprites = {
  renewal: () => rasterizeSprite(RENEWAL, LIFE),
  healing_wave: () => rasterizeSprite(HEALING_WAVE, LIFE),
  flower_field: () => rasterizeSprite(FLOWER_FIELD, MEADOW),
  sanctuary: () => rasterizeSprite(SANCTUARY, LIFE),
  life_drain: () => rasterizeSprite(LIFE_DRAIN, DRAIN),
  verdant_growth: () => rasterizeSprite(VERDANT_GROWTH, SOIL),
  entangling_roots: () => rasterizeSprite(ENTANGLING_ROOTS, ROOTS),
  sacred_grove: () => rasterizeSprite(SACRED_GROVE, BLOSSOM),
};
