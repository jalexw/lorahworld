// spell-sprites.ts
//
// The icons of the spells the school trees teach (the staves' own spells
// have hand-made PNGs under public/spells), hand-drawn as 16×16 palette
// sprites in each school's colours — the same outline / body / highlight /
// core ramp the comet icons use — and rendered into public/spells by
// `scripts/render-item-icons.ts`.

import type { SpellId } from "@lorahworld/common/Combat";
import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const FIRE: SpritePalette = {
  o: [217, 79, 0, 255],
  m: [255, 122, 26, 255],
  l: [255, 210, 63, 255],
  c: [255, 243, 176, 255],
};
const WATER: SpritePalette = {
  o: [24, 96, 196, 255],
  m: [73, 160, 255, 255],
  l: [150, 215, 255, 255],
  c: [230, 248, 255, 255],
};
const WIND: SpritePalette = {
  o: [95, 179, 154, 255],
  m: [184, 245, 230, 255],
  l: [242, 255, 251, 255],
  c: [255, 255, 255, 255],
};
const EARTH: SpritePalette = {
  o: [77, 59, 34, 255],
  m: [140, 115, 81, 255],
  l: [179, 154, 112, 255],
  c: [217, 201, 162, 255],
};
const LIFE: SpritePalette = {
  o: [31, 157, 69, 255],
  m: [94, 232, 120, 255],
  l: [216, 255, 224, 255],
  c: [244, 255, 246, 255],
  y: [255, 210, 63, 255],
};

/** Three embers flung in a fan. */
const EMBER_VOLLEY: readonly string[] = [
  "................",
  "................",
  ".......o........",
  "......omo.......",
  ".....omlmo......",
  ".....omcmo......",
  "..o...ooo....o..",
  ".omo........omo.",
  "omlmo......omlmo",
  "omcmo......omcmo",
  ".ooo........ooo.",
  "................",
  "...l...l....l...",
  "................",
  ".....l....l.....",
  "................",
];

/** A great ball of flame streaking down out of the sky. */
const METEOR: readonly string[] = [
  "..............lo",
  "............llmo",
  "...........lmmo.",
  "..........lmmo..",
  ".....oooolmmo...",
  "...oommmmmmo....",
  "..ommlllmmmmo...",
  ".omllcccllmmo...",
  ".omlccccclmmo...",
  "omlccccccllmo...",
  "omlccccccllmo...",
  "omllccccllmmo...",
  ".omllllllmmo....",
  ".oommmmmmmoo....",
  "...oooooooo.....",
  "................",
];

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

/** Pebbles scattered in a fan. */
const PEBBLE_SPRAY: readonly string[] = [
  "................",
  "..........ooo...",
  ".........olcmo..",
  "....oo...ommmo..",
  "...olmo...ooo...",
  "...ommo.........",
  "....oo.....ooo..",
  "..........olmmo.",
  "......oo..ommmo.",
  ".....olmo..ooo..",
  ".....ommo.......",
  "..oo..oo........",
  ".olmo...........",
  ".ommo...........",
  "..oo............",
  "................",
];

/** A huge boulder at the top of its arc. */
const BOULDER_TOSS: readonly string[] = [
  "................",
  "........ooooo...",
  "......oollllmoo.",
  ".....olcclllmmmo",
  ".....olcllmmmmmo",
  ".....ollmmmmomo.",
  "....oommmmmmmmo.",
  "....ommmommmmmo.",
  "....oommmmmmmoo.",
  "..l...oooooooo..",
  "................",
  ".l..............",
  "................",
  "l...............",
  "................",
  "................",
];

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

/** The taught spells' icons, keyed by spell id (see `SpellDefinition.icon_path`). */
export const SPELL_ICON_SPRITES: Partial<Record<SpellId, () => IPixelImage>> = {
  ember_volley: () => rasterizeSprite(EMBER_VOLLEY, FIRE),
  meteor: () => rasterizeSprite(METEOR, FIRE),
  water_jet: () => rasterizeSprite(WATER_JET, WATER),
  bubble_barrage: () => rasterizeSprite(BUBBLE_BARRAGE, WATER),
  zephyr_dart: () => rasterizeSprite(ZEPHYR_DART, WIND),
  gale: () => rasterizeSprite(GALE, WIND),
  pebble_spray: () => rasterizeSprite(PEBBLE_SPRAY, EARTH),
  boulder_toss: () => rasterizeSprite(BOULDER_TOSS, EARTH),
  renewal: () => rasterizeSprite(RENEWAL, LIFE),
  healing_wave: () => rasterizeSprite(HEALING_WAVE, LIFE),
  flower_field: () => rasterizeSprite(FLOWER_FIELD, MEADOW),
};
