// spell-sprites/arcane.ts — the arcane school's spell icons (after
// Frieren's magic), in pale violet light running to white.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { ARCANE, type SpellIconSprites } from "./shared";

/** Zoltraak: a lance of pale light loosed out of a small magic circle. */
const ZOLTRAAK: readonly string[] = [
  "...............c",
  "............mlcl",
  "...........mlclm",
  "..........mlclm.",
  ".........mlclm..",
  "........mlclm...",
  ".......mlclm....",
  "......mlclm.....",
  ".....mlclm......",
  "....mlclm.......",
  "...mlclm........",
  ".ooo............",
  "o.l.o...........",
  "olclo...........",
  "o.l.o...........",
  ".ooo............",
];

/** Defensive magic: a hexagonal ward, a smaller hexagon glowing at its heart. */
const DEFENSIVE_MAGIC: readonly string[] = [
  "................",
  ".......oo.......",
  ".....oolloo.....",
  "...oollmmlloo...",
  "..ollmmmmmmllo..",
  "..olmmmllmmmlo..",
  "..olmllccllmlo..",
  "..olmlcccclmlo..",
  "..olmlcccclmlo..",
  "..olmllccllmlo..",
  "..olmmmllmmmlo..",
  "..ollmmmmmmllo..",
  "...oollmmlloo...",
  ".....oolloo.....",
  ".......oo.......",
  "................",
];

/** Mana concealment: an eye whose light dissolves away into nothing. */
const MANA_CONCEALMENT: readonly string[] = [
  "................",
  "................",
  "............m...",
  "..............m.",
  ".....oooo.o.....",
  "...oolllll.o....",
  "..olllooo.l....l",
  ".olllocmmm.l.l..",
  ".olllommm.o.l...",
  "..ollloooo.l....",
  "...oollll.l.....",
  ".....ooooo.....m",
  "................",
  ".............m..",
  "................",
  "................",
];

/** Sorganeil: a ring of binding light with an unblinking eye inside it. */
const SORGANEIL: readonly string[] = [
  "................",
  ".....mllllm.....",
  "...mlcmmmmclm...",
  "..lm........ml..",
  ".lm..........ml.",
  ".l....oooo....l.",
  "lm..oolllloo..ml",
  "lc.olllocollo.cl",
  "lc.ollloomllo.cl",
  "lm..oolllloo..ml",
  ".l....oooo....l.",
  ".lm..........ml.",
  "..lm........ml..",
  "...mlcmmmmclm...",
  ".....mllllm.....",
  "................",
];

/** Catastravia: a storm of arrows of light raining down. */
const CATASTRAVIA: readonly string[] = [
  ".m..............",
  ".m.......m......",
  ".l.......m......",
  ".l.......l......",
  "clc..m...l......",
  ".c...m..clc..m..",
  ".....l...c...m..",
  ".....l.......l..",
  "....clc......l..",
  "...m.c......clc.",
  "...m...m...m.c..",
  "...l...m...m....",
  "...l...l...l....",
  "..clc..l...l....",
  "...c..clc.clc...",
  ".......c...c....",
];

/** Judradjim: lightning crashing down out of a storm cloud. */
const JUDRADJIM: readonly string[] = [
  "....ooo..ooo....",
  "..oodddoodddoo..",
  ".oddddddddddddo.",
  "oddddddddddddddo",
  ".oooooolcooooo..",
  "......lc........",
  ".....lc.........",
  "....lccccl......",
  ".......lc.......",
  "......lc........",
  ".....lcccl......",
  ".......lc.......",
  "......lc........",
  ".....lc.........",
  "..m..c...m......",
  "m...mlm....m....",
];

/** Blink: a figure crumbling away, a burst of light where it reappears. */
const BLINK: readonly string[] = [
  "...........l....",
  "........l..m..l.",
  ".........mlcml..",
  "........lcccccl.",
  ".........mlcml..",
  "........l..m..l.",
  "...........l....",
  "........m.......",
  ".......m........",
  "......o.........",
  ".....o..........",
  "..o.o...........",
  ".o.o.o..........",
  "o.o.o.o.........",
  ".o.o.o..........",
  "..o.o...........",
];

/** The arcane light under a dark storm. */
const STORM: SpritePalette = {
  ...ARCANE,
  d: [58, 44, 92, 255],
};

/** Gravity Well: a black point of crushing weight, light spiralling into it. */
const GRAVITY_WELL: readonly string[] = [
  "................",
  ".....mmmm.......",
  "...ooddddml...c.",
  "..odd....ddl....",
  ".od...llll.dl...",
  ".od..lddddl.dl..",
  "od..ldkkkkdldl..",
  "o..lldkkkkdldl..",
  "..ldldkkkkdll..o",
  "..ldldkkkkdl..do",
  "..ld.lddddl..do.",
  "...ld.llll...do.",
  "....ldd....ddo..",
  ".c...lmddddoo...",
  ".......mmmm.....",
  "................",
];

/** The arcane light round a black, crushing core. */
const VOID: SpritePalette = {
  ...ARCANE,
  d: [58, 44, 92, 255],
  k: [20, 12, 34, 255],
};

/** Starfall: shooting stars streaking down out of the sky. */
const STARFALL: readonly string[] = [
  ".........o......",
  "......l.m.......",
  ".....lcl.....c..",
  "....lcccl.......",
  ".....lcl...o....",
  "......l...o.....",
  ".m.......mo.....",
  "........mo......",
  "....l..mm.......",
  "....l.lm.......o",
  "...lcl......l.m.",
  ".llcccll...lcl..",
  "...lcl....lcccl.",
  "....l......lcl..",
  "....l.......l...",
  "................",
];

export const ARCANE_SPELL_ICONS: SpellIconSprites = {
  zoltraak: () => rasterizeSprite(ZOLTRAAK, ARCANE),
  defensive_magic: () => rasterizeSprite(DEFENSIVE_MAGIC, ARCANE),
  mana_concealment: () => rasterizeSprite(MANA_CONCEALMENT, ARCANE),
  sorganeil: () => rasterizeSprite(SORGANEIL, ARCANE),
  catastravia: () => rasterizeSprite(CATASTRAVIA, ARCANE),
  judradjim: () => rasterizeSprite(JUDRADJIM, STORM),
  blink: () => rasterizeSprite(BLINK, ARCANE),
  gravity_well: () => rasterizeSprite(GRAVITY_WELL, VOID),
  starfall: () => rasterizeSprite(STARFALL, ARCANE),
};
