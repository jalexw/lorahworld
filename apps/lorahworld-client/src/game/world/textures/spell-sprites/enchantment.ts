// spell-sprites/enchantment.ts — the enchantments' spell icons, in warm
// gold over pearl.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { ENCHANTMENT, type SpellIconSprites } from "./shared";

/** Boon: a mote of golden light sent off on a trail of sparkles. */
const BOON: readonly string[] = [
  "........p.......",
  "..........oooo..",
  ".........omllmo.",
  ".........olccmo.",
  ".........olccmo.",
  ".........ommmmo.",
  "......p...oooo..",
  "........l.......",
  ".......m........",
  ".....c..........",
  "....clc.........",
  ".....c..........",
  "...m............",
  "..l.............",
  ".m..............",
  "................",
];

/** Lumen: a little orb of light shining in every direction. */
const LUMEN: readonly string[] = [
  "................",
  ".......cc.......",
  "..l....ll....l..",
  "...m........m...",
  "......oooo......",
  ".....ollllo.....",
  "....olccllmo....",
  ".cl.olcclllo.lc.",
  ".cl.olclllmo.lc.",
  "....ollllmmo....",
  ".....ollmmo.....",
  "......oooo......",
  "...m........m...",
  "..l....ll....l..",
  ".......cc.......",
  "................",
];

/** Haste: a winged boot with the wind of its speed behind it. */
const HASTE: readonly string[] = [
  "................",
  "................",
  "................",
  "......ooooo.....",
  "pp....ollmo.....",
  ".ppc...olmo.....",
  "..ppcc.olmo.....",
  "pppppccolmo.....",
  ".pppcccolmmo....",
  "...ppccolmmmoo..",
  "..mmm..olmmmmmo.",
  ".......ommmmmmmo",
  ".mmmm..ooooooooo",
  "...mmm..........",
  "................",
  "................",
];

/** Clarity: a drop of mana, its eye closed in calm, under golden sparkles. */
const CLARITY: readonly string[] = [
  "................",
  "............c...",
  "..l....nn..clc..",
  "......nBBn..c...",
  "......nwBn......",
  ".....nwBbbn...l.",
  "....nwBbbbbn....",
  "....nBbbbbbn....",
  "...nBwbbbbwbn...",
  "...nbbwwwwbbn...",
  ".l.nbbbbbbbbn...",
  "....nbbbbbbn..l.",
  ".....nnnnnn.....",
  "................",
  "..m.........m...",
  "................",
];

/** A drop of mana's blues among the gold. */
export const MANA_DROP: SpritePalette = {
  ...ENCHANTMENT,
  n: [30, 60, 140, 255],
  b: [64, 124, 222, 255],
  B: [140, 190, 255, 255],
  w: [232, 244, 255, 255],
};

/** Aegis: a golden shield bearing a cross of pearl. */
const AEGIS: readonly string[] = [
  "c..............c",
  "..oooooooooooo..",
  "..ocllllllllmo..",
  "..oclllpplllmo..",
  "..oclllpplllmo..",
  "..ocppppppppmo..",
  "..ocppppppppmo..",
  "..oclllpplllmo..",
  "..oclllpplllmo..",
  "...olllppllmo...",
  "....ollpplmo....",
  ".c...olppmo...c.",
  "......olmo......",
  ".......oo.......",
  "................",
  "................",
];

/** The wayfarer's blessing: a road winding off under a guiding star. */
const WAYFARERS_BLESSING: readonly string[] = [
  "............l...",
  "...l.......mcm..",
  "..........lcccl.",
  "......m....mcm..",
  "..m.........l...",
  "................",
  ".....GggggG.....",
  "..GgggggRggggG..",
  ".GgGggggrRgGggG.",
  "gggggggrrRgggggg",
  "ggGggggRrrRggggg",
  "ggggggRrrrRggGgg",
  "gggggRrrrrRggggg",
  "gGgggRrrrrrRgggg",
  "ggggRrrrrrrrRgGg",
  "gggRrrrrrrrrRggg",
];

/** Green country and a dusty road under the gold. */
const COUNTRY_ROAD: SpritePalette = {
  ...ENCHANTMENT,
  g: [96, 156, 72, 255],
  G: [62, 112, 52, 255],
  r: [204, 170, 118, 255],
  R: [146, 112, 72, 255],
};

/** Battle Hymn: a sword raised to a rousing hymn, its notes ringing out. */
const BATTLE_HYMN: readonly string[] = [
  "...oo...........",
  "..ocpo..........",
  "..ocpo.....mmmmm",
  "..ocpo.....mmmmm",
  "..ocpo.....m...m",
  "..ocpo.....m...m",
  "..ocpo.....m...m",
  "..ocpo....mm..mm",
  "..ocpo...mlm.mlm",
  "..ocpo...mm..mm.",
  "omllllmo....mm..",
  "oooooooo....m.m.",
  "..ommo......m...",
  "..ommo.....mm...",
  "..olco....mlm...",
  "...oo.....mm....",
];

export const ENCHANTMENT_SPELL_ICONS: SpellIconSprites = {
  boon: () => rasterizeSprite(BOON, ENCHANTMENT),
  lumen: () => rasterizeSprite(LUMEN, ENCHANTMENT),
  haste: () => rasterizeSprite(HASTE, ENCHANTMENT),
  clarity: () => rasterizeSprite(CLARITY, MANA_DROP),
  aegis: () => rasterizeSprite(AEGIS, ENCHANTMENT),
  wayfarers_blessing: () => rasterizeSprite(WAYFARERS_BLESSING, COUNTRY_ROAD),
  battle_hymn: () => rasterizeSprite(BATTLE_HYMN, ENCHANTMENT),
};
