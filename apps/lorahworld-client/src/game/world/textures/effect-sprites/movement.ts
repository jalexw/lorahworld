// effect-sprites/movement.ts — the icons of the effects that change how
// a player moves: haste, water walking and featherfall.

import { rasterizeSprite } from "../sprite-raster";
import { ENCHANTMENT, WIND } from "../spell-sprites/shared";
import { WALKED_WATER, WATER_WALKING } from "../spell-sprites/water";
import type { EffectIconSprite } from "./shared";

/** Haste: chevrons racing forward, gold, the wind of them behind. */
const HASTE: readonly string[] = [
  "................",
  "................",
  ".olm...olm......",
  "..olm...olm.....",
  "mm.olm...olm....",
  "....olm...olm...",
  ".....olm...olm..",
  "m.....olm...olm.",
  ".m....olm...olm.",
  ".....olm...olm..",
  "....olm...olm...",
  "mm.olm...olm....",
  "..olm...olm.....",
  ".olm...olm......",
  "................",
  "................",
];

/** Featherfall: a feather drifting down on the air. */
const FEATHERFALL: readonly string[] = [
  "................",
  "..........ooocc.",
  ".......oommccc..",
  "......oomcccll..",
  ".....ommcclll...",
  "....ommcllll....",
  "...ommcllll.....",
  "...omcllll......",
  "...ocllll.......",
  "..occlll...m....",
  "..ocll...m......",
  "..c.........m...",
  "..c...........m.",
  ".cc.............",
  ".c...........m..",
  "................",
];

export const MOVEMENT_EFFECT_ICONS = {
  haste: () => rasterizeSprite(HASTE, ENCHANTMENT),
  // The same boot on the water as the spell that lays it
  water_walking: () => rasterizeSprite(WATER_WALKING, WALKED_WATER),
  featherfall: () => rasterizeSprite(FEATHERFALL, WIND),
} as const satisfies Record<string, EffectIconSprite>;
