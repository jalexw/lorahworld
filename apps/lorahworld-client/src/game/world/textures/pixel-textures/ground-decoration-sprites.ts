// ground-decoration-sprites.ts
//
// The crossed-plane plants and the ground decorations' item icons, drawn as
// palette sprites (rasterized by sprite-raster.ts; the flowers live in
// flower-sprites.ts): the grass tuft and the dead bush the world draws on
// crossed planes, and the icons of the stones, the bushes, the berries and
// the campfire. The greens are the meadow's (terrain-texture-recipes.ts),
// so a tuft stands in the grass it grows from.

import type { IPixelImage, RGBA } from "./pixel-image";
import { rasterizeSprite, type SpritePalette } from "../sprite-raster";

const GRASS_PALETTE: SpritePalette = {
  g: [108, 182, 74, 255],
  G: [150, 210, 100, 255],
  d: [70, 138, 60, 255],
};

// A tuft: several blades of three greens fanning out from the ground line.
const TALL_GRASS_SPRITE: readonly string[] = [
  "................",
  "................",
  "......G.........",
  "..d...G....G....",
  "..d..gG....G....",
  "..dg.gG.G..Gd...",
  "...g.gG.G.gGd...",
  "...g.gGdG.gGd.d.",
  ".G.gd.GdG.gG.dd.",
  ".G.gd.Gdg.gg.d..",
  ".Gg.d.Gdg.g.dd..",
  ".Ggdd.gdggg.d...",
  "..gdd.gdg.gdd...",
  "..gd.ggdg.gd....",
  "...ggggdgggd....",
  "...ggggggggg....",
];

export function renderTallGrassSprite(): IPixelImage {
  return rasterizeSprite(TALL_GRASS_SPRITE, GRASS_PALETTE);
}

// A dead bush: a tangle of dry, leafless twigs branching up from a short
// stem, in two browns.
const DEAD_BUSH_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "..t.........t...",
  "...t...t....t...",
  "...t..tT...t....",
  "....t.tT..t.....",
  ".t...tT..t..t...",
  "..t..tT.tT.t....",
  "...t.tTtT.t.....",
  "....tTTTTt......",
  "......TT........",
  "......TT........",
  "......TT........",
  ".....TTTT.......",
  "................",
];

export function renderDeadBushSprite(): IPixelImage {
  return rasterizeSprite(DEAD_BUSH_SPRITE, {
    t: [164, 120, 72, 255], // twigs
    T: [118, 84, 50, 255], // the stem and shaded branches
  });
}

// The stones item icon: three rounded pebbles in a pile.
const STONES_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "......hhh.......",
  ".....hLLLs......",
  ".....hLLLs......",
  "......sss.......",
  "..hhh.....hhhh..",
  ".hLLLs...hLLLLs.",
  ".hLLLLs..hLLLLs.",
  ".hLLLLs..sLLLLs.",
  "..sssss...ssss..",
  "................",
  "................",
  "................",
];

export function renderStonesSprite(): IPixelImage {
  return rasterizeSprite(STONES_SPRITE, {
    h: [184, 180, 182, 255],
    L: [150, 146, 148, 255],
    s: [112, 108, 114, 255],
  });
}

// Bushes (item icons for the bush blocks, which render as 3D foliage in the
// world): a rounded mass of three greens with a shaded underside. `b` marks
// where the berry bush's berries go — the plain bush paints them as foliage.
const BUSH_PALETTE: SpritePalette = {
  d: [52, 112, 48, 255],
  g: [80, 152, 62, 255],
  G: [122, 186, 84, 255],
};

/** Berry red and its highlight, shared by the berry bush and berries icons. */
const BERRY_RGBA: RGBA = [214, 62, 84, 255];
const BERRY_HIGHLIGHT_RGBA: RGBA = [250, 160, 168, 255];

const BUSH_SPRITE: readonly string[] = [
  "................",
  "................",
  "................",
  ".....gGGg.......",
  "...gGGbGGGg.....",
  "..gGGgGGGGbGg...",
  ".gGbGGGGgGGGGg..",
  ".gGgGGGbGGGGGGg.",
  ".ggGGGGgGGbGgGg.",
  ".dgggbGGGGgGGgd.",
  ".dggggggGgbgggd.",
  "..ddgggbgggggd..",
  "...dddgggggdd...",
  "....dddddddd....",
  "................",
  "................",
];

export function renderBushSprite(): IPixelImage {
  return rasterizeSprite(BUSH_SPRITE, { ...BUSH_PALETTE, b: BUSH_PALETTE.G! });
}

export function renderBerryBushSprite(): IPixelImage {
  return rasterizeSprite(BUSH_SPRITE, { ...BUSH_PALETTE, b: BERRY_RGBA });
}

// The berries item icon: a handful of berries, each with a highlight, and a
// leaf still attached to the top of the bunch.
const BERRIES_SPRITE: readonly string[] = [
  "................",
  "................",
  "......G.........",
  ".....GGg........",
  "....GGg.........",
  "...bbb.gbb......",
  "..bhbb.bhbb.....",
  "..bbbb.bbbb.....",
  "...bb...bb.bbb..",
  "......bbb.bhbb..",
  ".....bhbb.bbbb..",
  ".....bbbb..bb...",
  "......bb........",
  "................",
  "................",
  "................",
];

export function renderBerriesSprite(): IPixelImage {
  return rasterizeSprite(BERRIES_SPRITE, {
    b: BERRY_RGBA,
    h: BERRY_HIGHLIGHT_RGBA,
    g: BUSH_PALETTE.g!,
    G: BUSH_PALETTE.G!,
  });
}

// A campfire: two crossed charred logs over a ring of grey stones, flames
// licking up in orange and yellow. Drawn here so the hotbar icon shares
// the campfire block's palette.
const CAMPFIRE_SPRITE: readonly string[] = [
  "................",
  "................",
  ".......y........",
  "......yy........",
  "......yyo.......",
  ".....oyyo.......",
  ".....oyyoo..o...",
  "....ooyyyo.oo...",
  "...oooyyyooooo..",
  "...ooooyyoooo...",
  "..s.ooooooooo.s.",
  ".ss.dLLdddLLd.ss",
  ".sssdddLLLdddss.",
  "..ssLLLdddLLLs..",
  "....ssssssss....",
  "................",
];

export function renderCampfireSprite(): IPixelImage {
  return rasterizeSprite(CAMPFIRE_SPRITE, {
    o: [224, 122, 34, 255], // flame
    y: [255, 210, 74, 255], // flame core
    d: [74, 49, 32, 255], // charred log
    L: [110, 74, 36, 255], // log, lit side
    s: [110, 106, 100, 255], // ring of stones
  });
}
