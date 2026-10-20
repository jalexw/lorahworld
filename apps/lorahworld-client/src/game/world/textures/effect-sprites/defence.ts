// effect-sprites/defence.ts — the icons of the effects that ward a
// player: a barrier, stoneskin and mana concealment.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { ARCANE } from "../spell-sprites/shared";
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

export const DEFENCE_EFFECT_ICONS = {
  barrier: () => rasterizeSprite(BARRIER, ARCANE),
  stoneskin: () => rasterizeSprite(STONESKIN, STONE),
  concealed: () => rasterizeSprite(CONCEALED, ARCANE),
} as const satisfies Record<string, EffectIconSprite>;
