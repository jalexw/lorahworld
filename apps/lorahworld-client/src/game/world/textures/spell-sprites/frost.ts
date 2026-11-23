// spell-sprites/frost.ts — the frost school's spell icons, in icy blue
// rimed white.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { FROST, type SpellIconSprites } from "./shared";

/** A splinter of ice flung point first, frost glittering in its wake. */
const ICE_SHARD: readonly string[] = [
  "................",
  "............oo..",
  "...........olco.",
  "..........olccmo",
  ".........olccmo.",
  "........olccmmo.",
  ".......olcmmmo..",
  "......olcmmmo...",
  ".....olmmmmo....",
  "....olmmmoo.....",
  "...olmmoo.......",
  "...ommo.........",
  "..l.oo..........",
  "................",
  "l...l...........",
  "................",
];

/** Frost nova: a snowflake bursting out in a ring of bitter cold. */
const FROST_NOVA: readonly string[] = [
  ".....o...o......",
  "...o.......o....",
  ".......m........",
  ".o.m...l...m.o..",
  "....l.lll.l.....",
  "o....c.c.c....o.",
  "....l.ccc.l.....",
  "..mllcccccllm...",
  "....l.ccc.l.....",
  "o....c.c.c....o.",
  "....l.lll.l.....",
  ".o.m...l...m.o..",
  ".......m........",
  "...o.......o....",
  ".....o...o......",
  "................",
];

/** A great spear of ice, barbed at its head, trailing rime. */
const ICE_LANCE: readonly string[] = [
  "..............oo",
  "............oolo",
  "...........olcco",
  "..........olccmo",
  "...........occmo",
  "..........olcmoo",
  ".........olcmo..",
  "........olcmo...",
  ".......olcmo....",
  "......olcmo.....",
  ".....olcmo......",
  "....olcmo.......",
  "...olmmo........",
  "..olmo..........",
  ".l.o..l.........",
  "l..l............",
];

/** Glacial prison: a block of ice with a monster frozen inside it. */
const GLACIAL_PRISON: readonly string[] = [
  "................",
  "....ooooooooooo.",
  "...ocllllllllso.",
  "..ocllllllllsso.",
  ".ooooooooooosso.",
  ".occmmmmmmmosso.",
  ".ocmmmkkmmmosso.",
  ".ocmmkckkmmosso.",
  ".ommmkkkkmmosso.",
  ".ommkkkkkkmosso.",
  ".ommkmkkmkmosso.",
  ".ommmkmmkmmosso.",
  ".ommmmmmmmmoso..",
  ".ommmmmmmmmoo...",
  ".ooooooooooo....",
  "................",
];

/** The ice block's shaded side and the shadow frozen in it. */
const PRISON_ICE: SpritePalette = {
  ...FROST,
  s: [92, 164, 212, 255],
  k: [36, 58, 92, 255],
};

/** A blizzard: snow driven slantwise out of a heavy cloud. */
const BLIZZARD: readonly string[] = [
  ".....oooo.......",
  "...oollllooooo..",
  "..olccccllllllo.",
  ".olccccllllllllo",
  ".ollllllmmmmmmlo",
  "..oommmmmmmmmoo.",
  "....oooooooooo..",
  "..m...c.....m...",
  ".m...ccc...m....",
  "......c...m..c..",
  "...c.......cmc..",
  "..ccc..m.....c..",
  "...c..m..c......",
  ".....m..ccc..m..",
  "....m....c..m...",
  "..........m.....",
];

/** Hailstorm: hailstones hammering down out of a dark, heavy cloud. */
const HAILSTORM: readonly string[] = [
  "....kkk...kkk...",
  "..kkDDDkkkDDDk..",
  ".kDDdddDDDdddDk.",
  "kDddddddddddddDk",
  "kdddddddddddddDk",
  ".kdddkkkkdddddk.",
  "..kkk....kkkkk..",
  "...m....m...m...",
  "...m....m...oo..",
  "..oo....m..olco.",
  ".olco...m..ollo.",
  ".ollo..oo...oo..",
  "..oo..olco......",
  "......ollo......",
  "...l...oo...l...",
  "..l.l......l.l..",
];

/** The frost palette under a slate-dark hail cloud. */
const HAIL_CLOUD: SpritePalette = {
  ...FROST,
  k: [42, 52, 74, 255],
  d: [66, 80, 106, 255],
  D: [96, 112, 140, 255],
};

export const FROST_SPELL_ICONS: SpellIconSprites = {
  ice_shard: () => rasterizeSprite(ICE_SHARD, FROST),
  frost_nova: () => rasterizeSprite(FROST_NOVA, FROST),
  ice_lance: () => rasterizeSprite(ICE_LANCE, FROST),
  glacial_prison: () => rasterizeSprite(GLACIAL_PRISON, PRISON_ICE),
  blizzard: () => rasterizeSprite(BLIZZARD, FROST),
  hailstorm: () => rasterizeSprite(HAILSTORM, HAIL_CLOUD),
};
