// dungeon-face-textures.ts
//
// The dungeon blocks' pixel-art recipes: each dungeon's walls — the Old
// Crypt's and the Catacombs' soot-black masonry, a barrow's mossy
// fieldstone, a spider warren's cobwebbed rock, the Golem Forge's basalt
// with its glowing seams, the Demon King's demonstone with its crimson
// mortar — the castle's drawbridge planks and carpet, and the rune-cut
// rift stone of a rift's arch. The same on every face. Spread into
// BLOCK_FACE_TEXTURE_RECIPES by block-face-textures.ts.

import type { DungeonBlockType } from "@lorahworld/common/Blocks";
import type { ISurfaceTextureRecipe } from "./pixel-textures";

export const DUNGEON_FACE_TEXTURE_RECIPES: Partial<
  Record<DungeonBlockType, ISurfaceTextureRecipe>
> = {
  // The dungeon walls: soot-black masonry — mortar courses every four
  // pixels, joints every eight (bark and strata together lay the bricks),
  // the odd pale chip and patch of grime.
  DUNGEON_WALL: {
    seed: 0xd0a1,
    base: [74, 70, 76],
    contrast: 0.14,
    strata: { color: [38, 36, 42], period: 4 },
    bark: { color: [44, 42, 48], period: 8 },
    flecks: [
      { chance: 0.04, color: [104, 100, 106] }, // chipped edges
      { chance: 0.04, color: [52, 58, 46] }, // damp grime
    ],
  },
  // A barrow's fieldstone: rough grey-brown courses laid without mortar
  // (wide, wandering strata), furred with moss and threaded with roots.
  BARROW_WALL: {
    seed: 0xba77,
    base: [96, 94, 80],
    contrast: 0.2,
    strata: { color: [54, 52, 42], period: 5 },
    flecks: [
      { chance: 0.09, color: [74, 108, 50] }, // moss
      { chance: 0.04, color: [104, 140, 64] }, // sunlit moss tips
      { chance: 0.03, color: [62, 44, 30] }, // roots
    ],
  },
  // A spider warren's rock: raw brown cave stone shrouded in cobweb — pale
  // silk strands where the noise seams run, and tufts of it caught about.
  WEBBED_WALL: {
    seed: 0x5b1d,
    base: [86, 76, 68],
    contrast: 0.22,
    cracks: { color: [214, 212, 204], width: 0.03 },
    flecks: [
      { chance: 0.05, color: [232, 230, 222] }, // tufts of silk
      { chance: 0.04, color: [52, 44, 40] }, // shadowed hollows
    ],
  },
  // The Golem Forge's basalt: near-black stone split by seams that still
  // glow orange (the texture doubles as the emissive map, so only the
  // seams and the odd ember shine).
  FORGE_WALL: {
    seed: 0xf09e,
    base: [38, 34, 36],
    contrast: 0.12,
    cracks: { color: [255, 140, 40], width: 0.018 },
    flecks: [
      { chance: 0.006, color: [200, 84, 28] }, // embers
      { chance: 0.05, color: [22, 20, 22] },
    ],
  },
  // Demonstone: blood-dark bricks laid in courses of crimson mortar (strata
  // and bark lay the bricks, as the dungeon wall's do) that glow — the
  // texture doubles as the emissive map, the bright mortar shining and the
  // dark bricks hardly at all.
  CASTLE_WALL: {
    seed: 0xca57,
    base: [58, 34, 38],
    contrast: 0.12,
    strata: { color: [178, 36, 30], period: 4 },
    bark: { color: [150, 30, 26], period: 8 },
    flecks: [
      { chance: 0.04, color: [34, 20, 24] }, // soot
      { chance: 0.01, color: [220, 70, 40] }, // embers in the mortar
    ],
  },
  // The drawbridge: black-oak planks (bark stripes are the gaps between
  // them) studded with iron nails.
  DRAWBRIDGE: {
    seed: 0xb41d,
    base: [92, 62, 38],
    contrast: 0.16,
    bark: { color: [46, 30, 18], period: 4 },
    flecks: [
      { chance: 0.02, color: [74, 74, 80] }, // nail heads
      { chance: 0.05, color: [72, 48, 28] }, // grain
    ],
  },
  // The throne room's carpet: crimson velvet worked with gold thread.
  ROYAL_CARPET: {
    seed: 0xc4a9,
    base: [150, 26, 40],
    contrast: 0.08,
    flecks: [
      { chance: 0.025, color: [214, 170, 64] }, // gold thread
      { chance: 0.04, color: [118, 18, 30] }, // the nap's shadow
    ],
  },
  // Rift stone: near-black rock cut with runes that glow a sullen red
  // (drawn as bright "cracks" where the noise seams run; the texture
  // doubles as the emissive map, so only the runes shine).
  DUNGEON_GATE: {
    seed: 0xd0a7,
    base: [44, 30, 36],
    contrast: 0.16,
    cracks: { color: [220, 56, 52], width: 0.04 },
    flecks: [
      { chance: 0.03, color: [150, 40, 40] },
      { chance: 0.03, color: [24, 16, 20] },
    ],
  },
};
