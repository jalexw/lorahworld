// effect-sprites/mob-debuffs.ts — the icons of the effects laid on mobs:
// bound, chilled and burning.

import { rasterizeSprite } from "../sprite-raster";
import { ARCANE, FIRE, FROST } from "../spell-sprites/shared";
import type { EffectIconSprite } from "./shared";

/** Bound: two chains of light crossed and knotted fast. */
const BOUND: readonly string[] = [
  ".ll..........ll.",
  "l..m........l..m",
  "l..m........l..m",
  ".mm.mm....mm.mm.",
  "...m..o..m..o...",
  "...m..o..m..o...",
  "....oo.ll.oo....",
  "......lccm......",
  "......lccm......",
  "....ll.mm.mm....",
  "...l..m..m..o...",
  "...l..m..m..o...",
  ".mm.mm....oo.ll.",
  "m..o........l..m",
  "m..o........l..m",
  ".oo..........mm.",
];

/** Chilled: a crisp snowflake. */
const CHILLED: readonly string[] = [
  ".......l........",
  ".......l........",
  "..l...mlm...l...",
  "...l...l...l....",
  "....l.mlm.l.....",
  ".....c.c.c......",
  "..m.m.ccc.m.m...",
  "lllllccccclllll.",
  "..m.m.ccc.m.m...",
  ".....c.c.c......",
  "....l.mlm.l.....",
  "...l...l...l....",
  "..l...mlm...l...",
  ".......l........",
  ".......l........",
  "................",
];

/** Burning: a single tongue of flame. */
const BURNING: readonly string[] = [
  "................",
  "........o.......",
  ".......om.......",
  ".......oml......",
  "......omlmo.....",
  "...o..omllmo....",
  "..om.omlclmo.o..",
  "..omoomlcclmoom.",
  ".omlmmlccclmmlo.",
  ".omllllcccllllo.",
  "omlllcccccllllmo",
  "omllcccccccllmo.",
  "omllcccccccllmo.",
  ".omllcccccllmo..",
  "..oommllllmmoo..",
  "....oooooooo....",
];

export const MOB_DEBUFF_EFFECT_ICONS = {
  bound: () => rasterizeSprite(BOUND, ARCANE),
  chilled: () => rasterizeSprite(CHILLED, FROST),
  burning: () => rasterizeSprite(BURNING, FIRE),
} as const satisfies Record<string, EffectIconSprite>;
