// effect-sprites/power.ts — the icons of the effects that strengthen a
// player: empowered, clarity and lumen.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { ENCHANTMENT, FIRE } from "../spell-sprites/shared";
import { MANA_DROP } from "../spell-sprites/enchantment";
import type { EffectIconSprite } from "./shared";

/** Empowered: an arrow rising out of the flames. */
const EMPOWERED: readonly string[] = [
  "................",
  ".......oo.......",
  "......occo......",
  ".....olccmo.....",
  "....ollclmmo....",
  "...olllclmmmo...",
  "..ooollclmmooo..",
  ".....olcmmo.....",
  ".....olcmmo.....",
  "...o.olcmmo..o..",
  "..om.olcmmo.om..",
  "..mlmolcmmo.mlo.",
  ".olmlolcmmomllm.",
  ".mlmmolcmmollm..",
  "..m.molcmmomm...",
  ".....oooooo.....",
];

/** Clarity: a drop of mana with a golden arrow rising beside it. */
const CLARITY: readonly string[] = [
  "................",
  "............o...",
  "...........olo..",
  "..........olclo.",
  "....nn...oolcloo",
  "...nBBn....olo..",
  "...nwBn....olo..",
  "..nwBbbn...olo..",
  ".nwBbbbbn..olo..",
  ".nBbbbbbn..olo..",
  ".nbbbbbbn..olo..",
  ".nbbbbbbn..ooo..",
  "..nbbbbn........",
  "...nnnn....l....",
  "..........lcl...",
  "...........l....",
];

/** Lumen: a mote of light hanging at a shadowed shoulder. */
const LUMEN: readonly string[] = [
  "...........p....",
  "........p.....p.",
  "...........lm...",
  "..........lclm..",
  ".......p.lccclmp",
  ".........mlclmm.",
  "..oooo....mlmm..",
  ".onnnno.p..mm.p.",
  ".onnnno....p....",
  ".onnnno.........",
  ".onnnno.........",
  "..onno..........",
  "nonnnnooo.......",
  "nnnnnnnnno......",
  "nnnnnnnnno......",
  "nnnnnnnnnn......",
];

/** The gold of the mote over a shadowed figure. */
const SHOULDER_LIGHT: SpritePalette = {
  ...ENCHANTMENT,
  n: [70, 52, 40, 255],
};

export const POWER_EFFECT_ICONS = {
  empowered: () => rasterizeSprite(EMPOWERED, FIRE),
  clarity: () => rasterizeSprite(CLARITY, MANA_DROP),
  lumen: () => rasterizeSprite(LUMEN, SHOULDER_LIGHT),
} as const satisfies Record<string, EffectIconSprite>;
