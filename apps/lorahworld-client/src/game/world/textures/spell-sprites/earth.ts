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

/** Fissure: a straight crack splitting the ground away ahead, stones flung up. */
const FISSURE: readonly string[] = [
  "................",
  "..o..........o..",
  ".olo...oo...olo.",
  "..o...olmo...o..",
  "......ommo......",
  ".......oo.......",
  "................",
  "lllllllkllllllll",
  "mmmmmmlkommmmmmm",
  "mmommmmlkommmmmm",
  "mmmmmmlkkommmomm",
  "mmmmmmmlkkommmmm",
  "mommmmlkkkoommmm",
  "mmmmmlkkkkommomm",
  "mmmommlkkkkkommm",
  "ooooolkkkkkkoooo",
];

/** The earth's browns over the black of the crack. */
const RIFTED: SpritePalette = {
  ...EARTH,
  k: [34, 24, 14, 255],
};

/** Quicksand: a hand reaching up out of sand swirling down into a pit. */
const QUICKSAND: readonly string[] = [
  "................",
  ".......o........",
  ".....oohoo......",
  "....ohohohoo....",
  "....ohohohoho...",
  "..o.ohohohoho...",
  "..ohhhhhhhhho...",
  "...ohhhhhhhho...",
  "....ohhhhhhho...",
  ".....oHhhhho....",
  "..oooooHhhooooo.",
  ".osSSsmHhhmsSSso",
  "osSmSSmdddmSSmSo",
  "ossSmSSmmmSSmSso",
  ".ossSmmmmmmmSso.",
  "..oooooooooooo..",
];

/** Desert sand round a dark pit, and the skin of the hand sinking in it. */
const SAND: SpritePalette = {
  ...EARTH,
  o: [96, 66, 32, 255],
  m: [160, 120, 64, 255],
  s: [212, 176, 108, 255],
  S: [240, 218, 160, 255],
  d: [52, 34, 16, 255],
  h: [226, 176, 132, 255],
  H: [190, 134, 96, 255],
};

export const EARTH_SPELL_ICONS: SpellIconSprites = {
  pebble_spray: () => rasterizeSprite(PEBBLE_SPRAY, EARTH),
  boulder_toss: () => rasterizeSprite(BOULDER_TOSS, EARTH),
  stoneskin: () => rasterizeSprite(STONESKIN, GRANITE),
  earthquake: () => rasterizeSprite(EARTHQUAKE, EARTH),
  fissure: () => rasterizeSprite(FISSURE, RIFTED),
  quicksand: () => rasterizeSprite(QUICKSAND, SAND),
};
