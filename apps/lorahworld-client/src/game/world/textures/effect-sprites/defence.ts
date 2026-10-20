// effect-sprites/defence.ts — the icons of the effects that ward a
// player: a barrier, stoneskin, mana concealment and a flame ward.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { ARCANE, FIRE } from "../spell-sprites/shared";
import type { EffectIconSprite } from "./shared";

/** Barrier: a hollow hexagonal ward, a spark of mana at its heart. */
const BARRIER: readonly string[] = [
  "................",
  ".......oo.......",
  ".....oolloo.....",
  "...oollcclloo...",
  "..ollc....cllo..",
  "..olc......clo..",
  "..ol...cc...lo..",
  "..ol..cllc..lo..",
  "..ol..cllc..lo..",
  "..ol...cc...lo..",
  "..olc......clo..",
  "..ollc....cllo..",
  "...oollcclloo...",
  ".....oolloo.....",
  ".......oo.......",
  "................",
];

/** Stoneskin: a round buckler of fitted stones. */
const STONESKIN: readonly string[] = [
  "................",
  ".....oooooo.....",
  "...ooklssskoo...",
  "..osskssssksso..",
  "..osskssssksso..",
  ".okkkkkkkkkkkko.",
  ".osklsssklssklo.",
  ".osklssskssskso.",
  ".osksssskssskso.",
  ".osksssskssskso.",
  ".okkkkkkkkkkkko.",
  "..osssklssklso..",
  "..osssksssksso..",
  "...ooskssskoo...",
  ".....oooooo.....",
  "................",
];

/** Granite and its mortar. */
const STONE: SpritePalette = {
  o: [64, 56, 46, 255],
  s: [150, 144, 134, 255],
  k: [92, 84, 74, 255],
  l: [196, 190, 178, 255],
};

/** Concealed: a figure fading away into nothing below the shoulders. */
const CONCEALED: readonly string[] = [
  ".....oooooo.....",
  "....ollmmmmo....",
  "....olmmmmmo....",
  "....ommmmmmo....",
  "....ommmmmmo....",
  ".....ommmmo.....",
  "......oooo......",
  "...o.o.m.o.o....",
  "..o.l.m.m.m.o...",
  ".o.m.m.m.m.m.o..",
  "o.m.m.m.m.m.m.o.",
  ".l...m...m...m..",
  "o...m...m...m...",
  "...m...m...m....",
  "..m...m...m...o.",
  ".o...o...o...o..",
];

/** Flame Ward: a flame inside a ring of circling embers. */
const FLAME_WARD: readonly string[] = [
  ".....l.ll.l.....",
  "...l........l...",
  "..l..........l..",
  ".l.....oo.....l.",
  "......ommo......",
  "l....omllmo....l",
  "l....mlcclm....l",
  "....omlcclmo....",
  "l..omlcccclmo..l",
  "l..omlcccclmo..l",
  "...omlcccclmo...",
  ".l..omllllmo..l.",
  "..l..ommmmo..l..",
  "...l..oooo..l...",
  ".....l....l.....",
  "................",
];

export const DEFENCE_EFFECT_ICONS = {
  barrier: () => rasterizeSprite(BARRIER, ARCANE),
  stoneskin: () => rasterizeSprite(STONESKIN, STONE),
  concealed: () => rasterizeSprite(CONCEALED, ARCANE),
  flame_ward: () => rasterizeSprite(FLAME_WARD, FIRE),
} as const satisfies Record<string, EffectIconSprite>;
