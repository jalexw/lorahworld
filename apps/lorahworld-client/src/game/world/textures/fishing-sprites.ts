// fishing-sprites.ts
//
// The angler's icons (see @lorahworld/common/Fishing), hand-drawn 16×16
// palette sprites like the tools: the fishing rod — cork grip, reel, the
// line hanging from its tip to a red-and-white float — and the catch, one
// fish facing left in each species' colours (the perch's stripes and red
// fins, the trout's speckles and rosy stripe, the bass's dark band, the
// salmon's silver and pink, the golden carp's scales and whiskers, and the
// same fish grilled brown with grill marks), the round, spiky pufferfish
// and the pearly moonfish with its crescent of light. The fish palettes are
// also the held models' colours (`game/items/fishing/fish-palettes.ts`
// reads them), so a fish in the hand matches its icon. Rendered into
// `public/items/` by `scripts/render-item-icons.ts`.

import type { IPixelImage, RGBA } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

const FISHING_ROD_SPRITE: readonly string[] = [
  "..............r.",
  ".............wl.",
  "............w.l.",
  "...........w..l.",
  "..........w...l.",
  ".........W....l.",
  "........Wd....l.",
  ".......Wd.....l.",
  "......Wd......l.",
  ".....Wd......bb.",
  "....Wd.......BB.",
  "...cc........kk.",
  "..cc.rR.........",
  ".ccC.RR.........",
  "ccC.............",
  ".C..............",
];

export const FISHING_ROD_PALETTE: SpritePalette = {
  w: [196, 150, 96, 255], // the rod's light tip
  W: [160, 112, 64, 255], // the rod
  d: [104, 70, 40, 255], // the rod's shaded underside
  c: [214, 176, 120, 255], // the cork grip
  C: [160, 122, 76, 255], // the grip, shaded
  r: [196, 200, 208, 255], // the reel's rim, the tip ring
  R: [110, 114, 124, 255], // the reel
  l: [232, 236, 240, 255], // the line
  b: [214, 52, 52, 255], // the float's red cap
  B: [248, 248, 248, 255], // its white band
  k: [150, 30, 30, 255], // its red underside
};

// One fish, facing left: a plump body (`o` its outline, `H` the back, `M`
// the flank, `L` the belly, `g` the gill), the dorsal and belly fins and
// the forked tail (`F` / `T`, edged `t`), the eye (`e`) — and each
// species' markings (`S`, `P`, `w`) drawn over it.
const PERCH_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHSHHoo..tt",
  "..oHHgHSHHSHotTt",
  ".oMeMgMSMMSMMTt.",
  ".oMMMgMSMMSMMt..",
  ".oMMMgMSMMSMoTt.",
  "..oLLLLSLLSo.tTt",
  "...ooLLLLoo...tt",
  ".....oLLo.......",
  "......tt........",
  "................",
  "................",
];

const TROUT_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHSHHoo..tt",
  "..oHHgSHHSSHotTt",
  ".oMeMgMMSMMSMTt.",
  ".oMMMgPPPPPPMt..",
  ".oMMMgMMMMMMoTt.",
  "..oLLLLLLLLo.tTt",
  "...ooLLLLoo...tt",
  ".....oLLo.......",
  "......tt........",
  "................",
  "................",
];

const BASS_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHHHHoo..tt",
  "..oHHgHHHHHHotTt",
  ".oMeMgMMMSMMMTt.",
  ".oMSSgSSSSSSMt..",
  ".oMMMgMSMMMSoTt.",
  "..oLLLLLLLLo.tTt",
  "...ooLLLLoo...tt",
  ".....oLLo.......",
  "......tt........",
  "................",
  "................",
];

const SALMON_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHSHHoo..tt",
  "..oHHgHHSHSHotTt",
  ".oMeMgMMMMMSMTt.",
  ".oMMMgMMMMMMMt..",
  ".oMMMgMMMMMMoTt.",
  "..oLLLLLLLLo.tTt",
  "...ooLLLLoo...tt",
  ".....oLLo.......",
  "......tt........",
  "................",
  "................",
];

const GOLDEN_CARP_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHHHHoo..tt",
  "..oHHgHHHHHHotTt",
  ".oMeMgMSMSMSMTt.",
  ".oMMMgSMSMSMMt..",
  "woMMMgMSMSMSoTt.",
  ".woLLLLLLLLo.tTt",
  "...ooLLLLoo...tt",
  ".....oLLo.......",
  "......tt........",
  "................",
  "................",
];

const GRILLED_FISH_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....tFFFt......",
  ".....oHHHo......",
  "...ooHHGHHoo..tt",
  "..oHGgHHGHHGotTt",
  ".oMeMGMMMGMMMTt.",
  ".oMMMgGMMMGMMt..",
  ".oMMMgMGMMMGoTt.",
  "..oLLLLLLLLo.tTt",
  "...ooLLLLoo...tt",
  ".....oooo.......",
  "................",
  "................",
  "................",
];

const PUFFERFISH_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......k........",
  "................",
  "...k.ooooo.k....",
  "....oHHHHHo.....",
  "...oHHHHSHHo..T.",
  "...oeMMMMMMoTTT.",
  ".k.oMMMMMMSoTkT.",
  "...oMMMMMMMoTTT.",
  "...oLLSLLLLo....",
  "....oLLLLSo.....",
  "..k..ooooo..k...",
  "................",
  ".......k........",
  "................",
];

const MOONFISH_SPRITE: readonly string[] = [
  "................",
  "................",
  "......ttt.......",
  ".....oFFFo......",
  "...ooHHHHoo.....",
  "..oHHHHHHSHo....",
  "..oMMMMMMMSo.tt.",
  "..oeMMMMMMSottTt",
  "..oMMMMMMMSotTTt",
  "..oMMMMMMMSottTt",
  "..oMMMMMMSMo.tt.",
  "...ooLLLLoo.....",
  ".....oooo.......",
  "................",
  "................",
  "................",
];

const EYE: RGBA = [20, 20, 26, 255];

export const PERCH_PALETTE: SpritePalette = {
  o: [44, 58, 36, 255],
  H: [128, 150, 70, 255],
  M: [190, 186, 84, 255],
  L: [236, 226, 170, 255],
  S: [70, 86, 40, 255],
  g: [96, 110, 50, 255],
  e: EYE,
  F: [222, 96, 52, 255],
  t: [150, 56, 32, 255],
  T: [214, 120, 60, 255],
};

export const TROUT_PALETTE: SpritePalette = {
  o: [52, 56, 48, 255],
  H: [120, 122, 84, 255],
  M: [196, 190, 160, 255],
  L: [238, 232, 216, 255],
  S: [64, 60, 52, 255],
  P: [222, 132, 140, 255],
  g: [130, 120, 100, 255],
  e: EYE,
  F: [150, 140, 104, 255],
  t: [90, 84, 64, 255],
  T: [160, 150, 112, 255],
};

export const BASS_PALETTE: SpritePalette = {
  o: [30, 46, 30, 255],
  H: [64, 98, 52, 255],
  M: [128, 150, 82, 255],
  L: [226, 226, 182, 255],
  S: [36, 56, 32, 255],
  g: [70, 90, 50, 255],
  e: EYE,
  F: [80, 110, 62, 255],
  t: [40, 60, 34, 255],
  T: [90, 120, 66, 255],
};

export const SALMON_PALETTE: SpritePalette = {
  o: [54, 62, 76, 255],
  H: [110, 128, 152, 255],
  M: [196, 204, 214, 255],
  L: [240, 176, 168, 255],
  S: [60, 66, 84, 255],
  g: [150, 160, 176, 255],
  e: EYE,
  F: [140, 150, 168, 255],
  t: [80, 88, 104, 255],
  T: [150, 160, 176, 255],
};

export const GOLDEN_CARP_PALETTE: SpritePalette = {
  o: [120, 74, 10, 255],
  H: [252, 214, 92, 255],
  M: [244, 182, 40, 255],
  L: [255, 232, 150, 255],
  S: [255, 240, 180, 255],
  g: [200, 130, 30, 255],
  e: EYE,
  F: [250, 160, 50, 255],
  t: [170, 96, 20, 255],
  T: [248, 170, 60, 255],
  w: [200, 140, 60, 255],
};

export const GRILLED_FISH_PALETTE: SpritePalette = {
  o: [80, 44, 20, 255],
  H: [196, 128, 62, 255],
  M: [210, 150, 84, 255],
  L: [232, 196, 140, 255],
  G: [92, 52, 26, 255],
  g: [150, 96, 50, 255],
  e: [40, 24, 16, 255],
  F: [170, 104, 50, 255],
  t: [110, 62, 28, 255],
  T: [184, 118, 58, 255],
};

export const PUFFERFISH_PALETTE: SpritePalette = {
  o: [120, 90, 20, 255],
  H: [252, 222, 96, 255],
  M: [244, 200, 70, 255],
  L: [252, 240, 200, 255],
  S: [150, 104, 40, 255],
  k: [230, 190, 120, 255],
  e: EYE,
  T: [236, 176, 60, 255],
};

export const MOONFISH_PALETTE: SpritePalette = {
  o: [86, 96, 130, 255],
  H: [236, 240, 252, 255],
  M: [206, 214, 236, 255],
  L: [176, 188, 222, 255],
  S: [255, 255, 255, 255],
  e: [40, 44, 70, 255],
  F: [196, 206, 236, 255],
  t: [120, 132, 170, 255],
  T: [196, 206, 236, 255],
};

/** The angler's icons derived from sprites, by item type id (grilled fish is with the dishes). */
export const FISHING_SPRITES = {
  fishing_rod: (): IPixelImage => rasterizeSprite(FISHING_ROD_SPRITE, FISHING_ROD_PALETTE),
  perch: (): IPixelImage => rasterizeSprite(PERCH_SPRITE, PERCH_PALETTE),
  trout: (): IPixelImage => rasterizeSprite(TROUT_SPRITE, TROUT_PALETTE),
  bass: (): IPixelImage => rasterizeSprite(BASS_SPRITE, BASS_PALETTE),
  salmon: (): IPixelImage => rasterizeSprite(SALMON_SPRITE, SALMON_PALETTE),
  pufferfish: (): IPixelImage => rasterizeSprite(PUFFERFISH_SPRITE, PUFFERFISH_PALETTE),
  moonfish: (): IPixelImage => rasterizeSprite(MOONFISH_SPRITE, MOONFISH_PALETTE),
  golden_carp: (): IPixelImage => rasterizeSprite(GOLDEN_CARP_SPRITE, GOLDEN_CARP_PALETTE),
} as const;

/** Grilled fish's icon: a dish, so it is listed with the cooking's (`cooking-sprites.ts`). */
export function renderGrilledFishSprite(): IPixelImage {
  return rasterizeSprite(GRILLED_FISH_SPRITE, GRILLED_FISH_PALETTE);
}
