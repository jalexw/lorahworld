// spell-sprites/earth.ts — the earth school's spell icons.

import { rasterizeSprite, type SpritePalette } from "../sprite-raster";
import { EARTH, type SpellIconSprites } from "./shared";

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

/** A figure turned to granite, cracked like a weathered statue. */
const STONESKIN: readonly string[] = [
  ".....oooooo.....",
  "....ollsssso....",
  "....olssksso....",
  "....osssskso....",
  "....osskssso....",
  ".....osssso.....",
  "......oooo......",
  "...oooossoooo...",
  "..ollsssksssso..",
  ".olssssksssssso.",
  "olsssssskkssssso",
  "olssksssssskssso",
  "osssskssssskssso",
  "osksssssssksssso",
  "osssssssssssssso",
  "oooooooooooooooo",
];

/** Granite grey shading into the earth school's browns. */
const GRANITE: SpritePalette = {
  ...EARTH,
  s: [150, 144, 134, 255],
  k: [64, 56, 46, 255],
};

/** The ground split by a jagged crack, slabs heaving and stones flung up. */
const EARTHQUAKE: readonly string[] = [
  "................",
  "..o.........oo..",
  ".olo.......olmo.",
  "..o.....o...oo..",
  ".......olo......",
  "...oo...o.......",
  "..olmo.......o..",
  "ooommo..........",
  "llllloo......ooo",
  "mmmmmllo...oolll",
  "mmommmmo..olmmmm",
  "mmmommmo..ommomm",
  "mmmmommo.ommmmom",
  "ommmmmmo.ommmmmm",
  "oomoommmo.ommoom",
  "oooooooooooooooo",
];

export const EARTH_SPELL_ICONS: SpellIconSprites = {
  pebble_spray: () => rasterizeSprite(PEBBLE_SPRAY, EARTH),
  boulder_toss: () => rasterizeSprite(BOULDER_TOSS, EARTH),
  stoneskin: () => rasterizeSprite(STONESKIN, GRANITE),
  earthquake: () => rasterizeSprite(EARTHQUAKE, EARTH),
};
