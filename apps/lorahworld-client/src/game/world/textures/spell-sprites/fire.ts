// spell-sprites/fire.ts — the fire school's spell icons.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { FIRE, type SpellIconSprites } from "./shared";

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

/** A figure with the fire within blazing at its heart, sparks rising off it. */
const INNER_FIRE: readonly string[] = [
  ".l...oooooo...c.",
  "....oddddddo....",
  "..m.oddddddo.l..",
  "....oddddddo....",
  "....oddddddo....",
  ".....oddddo.....",
  "......oooo......",
  "...ooooddoooo...",
  "..odddddmddddo..",
  ".odddddmlmddddo.",
  "odddddmlclmddddo",
  "oddddmlcclmddddo",
  "oddddmlcclmddddo",
  "odddddmllmdddddo",
  "oddddddmmddddddo",
  "oooooooooooooooo",
];

/** The figure's smouldering body. */
const EMBER_BODY: SpritePalette = {
  ...FIRE,
  d: [104, 30, 12, 255],
};

/** Hellfire bursting up out of cracked, glowing ground. */
const HELLFIRE: readonly string[] = [
  ".......o........",
  "......omo.......",
  "......oml...o...",
  "..o...omlo.om...",
  ".om..omllo.oml..",
  ".oml.omclmooml..",
  "omlmoomcclmomlo.",
  "omllmmlcclmmllo.",
  "omlcllccccllclmo",
  ".mlccccccccccclo",
  "omlcccccccccclmo",
  "gomllccccccllmog",
  "ggoommllllmmoogg",
  "gggkggoooogggkgg",
  "gggkkggggggkkggg",
  "gggggkggggkggggg",
];

/** Darker, bloodier flames than a fireball's, over scorched ground. */
const HELL: SpritePalette = {
  o: [128, 16, 8, 255],
  m: [222, 50, 18, 255],
  l: [255, 132, 28, 255],
  c: [255, 222, 96, 255],
  g: [58, 34, 28, 255],
  k: [255, 96, 20, 255],
};

/** Flame Ward: a round shield wreathed in flame, a flame on its face. */
const FLAME_WARD: readonly string[] = [
  "....l......l....",
  "...lm..ll..ml...",
  "..lmo.lmml.oml..",
  "..oooooooooooo..",
  ".ommmmmllmmmmmo.",
  ".omllmlcclmllmo.",
  ".omlmmlcclmmlmo.",
  ".ommmlcccclmmmo.",
  ".ommmlcccclmmmo.",
  ".ommmmllllmmmmo.",
  "..ommmmmmmmmmo..",
  "..ommmmmmmmmmo..",
  "...ommmmmmmmo...",
  "....ommmmmmo....",
  ".....oooooo.....",
  "................",
];

/** Dragon's Breath: a dragon's head roaring out a widening cone of flame. */
const DRAGONS_BREATH: readonly string[] = [
  "................",
  "..............o.",
  ".............oml",
  "dd..........omlm",
  ".dd.......oomllm",
  "..ddd....omlllcl",
  ".dsssd..omllcccc",
  "dslsssdomlcccccc",
  "dsssdmlccccccccc",
  "dsddddomlccccccc",
  ".ddd....omllcccc",
  ".........omlllcl",
  "..........oomllm",
  "............omlm",
  ".............oml",
  "..............o.",
];

/** The dragon's dark, smouldering scales. */
const DRAGON: SpritePalette = {
  ...FIRE,
  d: [74, 24, 16, 255],
  s: [136, 46, 24, 255],
};

/** Wildfire: a ring of flames burning round a patch of scorched ground. */
const WILDFIRE: readonly string[] = [
  "................",
  "................",
  "................",
  ".......o........",
  "...o..omo...o...",
  "..omo.mlm..omo..",
  "..mlm.lcl..mlm..",
  "o.lclkmcmkklcl.o",
  "ommcmggggggmcmmo",
  "mlgoggggggggoglm",
  "lcomoggogggomocl",
  "kgmlmgomoggmlmgk",
  ".klclgmlmgglclk.",
  "..mcmglclggmcm..",
  "....kkmcmkkk....",
  "................",
];

/** Scorched ground and the embers glowing round its rim. */
const SCORCHED: SpritePalette = {
  ...FIRE,
  g: [72, 42, 30, 255],
  k: [196, 70, 16, 255],
};

export const FIRE_SPELL_ICONS: SpellIconSprites = {
  ember_volley: () => rasterizeSprite(EMBER_VOLLEY, FIRE),
  meteor: () => rasterizeSprite(METEOR, FIRE),
  inner_fire: () => rasterizeSprite(INNER_FIRE, EMBER_BODY),
  hellfire: () => rasterizeSprite(HELLFIRE, HELL),
  flame_ward: () => rasterizeSprite(FLAME_WARD, FIRE),
  dragons_breath: () => rasterizeSprite(DRAGONS_BREATH, DRAGON),
  wildfire: () => rasterizeSprite(WILDFIRE, SCORCHED),
};
