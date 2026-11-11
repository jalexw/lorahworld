// fortress-sprites.ts
//
// The castle blocks' sprites (see the common package's
// fortress-block-types.ts), hand-drawn palette sprites like the flowers.
// Three the world draws: the ivy that lies flat against a wall — two
// woody stems winding up through dark, glossy leaves, drawn so a column of
// it runs on unbroken from one block to the next — the cobweb strung on
// the crossed planes of a `cross` block, and the heraldic banner's cloth —
// faded azure under a gold hem, a gold crown set with rubies, its foot
// worn into ragged tails (blocks/fortress/wall-banner-geometry.ts). And the
// hotbar icons of the shaped blocks: the portcullis's iron grating (its
// crossings rusted, spikes at its foot), the banner on its rod, the suit
// of armour on its stand and the weapon rack; the cubes' icons are their
// own faces (scripts/render-item-icons.ts).

import type { IPixelImage } from "./pixel-textures";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

export const IVY_PALETTE: SpritePalette = {
  s: [86, 66, 44, 255], // a woody stem
  G: [86, 150, 64, 255], // a leaf catching the light
  g: [58, 118, 50, 255], // a leaf
  d: [38, 86, 40, 255], // a leaf in shadow
};

/** Ivy: two stems winding up, leaves either side; the top row runs on into the bottom. */
export const IVY_SPRITE: readonly string[] = [
  ".gGgs..Ggdgs.Gg.",
  ".Ggds.gGGg.sGdg.",
  "..d..sdggdsdgG..",
  ".Gg..sgdg.s.d...",
  "gGGg.sdggGgs....",
  "dggds..dGdgs....",
  "gdg.s....d..s...",
  "Ggds........sgGg",
  ".d.s...Gg...sdgG",
  "...s.ggGGg.s..d.",
  "....sddggd.s..Gg",
  "gGg.s.ddgds..gGG",
  "ddgGgs..d.s..dgg",
  "..Ggds..Gg.sgGd.",
  "...dsGg.dg.sdgG.",
  "....sdg..Ggs.d..",
];

export const COBWEB_PALETTE: SpritePalette = {
  W: [232, 232, 236, 255], // the threads near the hub, catching the light
  w: [190, 192, 198, 255], // the fainter threads further out
};

/** A cobweb: eight spokes from its hub and two rings of silk, torn here and there. */
export const COBWEB_SPRITE: readonly string[] = [
  "w......w......w.",
  ".www.wwwwwwwww..",
  ".ww....w....ww..",
  ".w.w...w...w.w..",
  "....WwwWwwW..w..",
  ".w..wW.W.Ww..w..",
  ".w..w..W..w..w..",
  "wwwwWWWWWWWwwww.",
  ".w..w..W..w..w..",
  ".w..wW.W.Ww.....",
  ".w..WwwWwwW.....",
  "...w...w...w.w..",
  ".ww....w....ww..",
  ".wwwwwwwww..ww..",
  "w......w......w.",
  "................",
];

export const BANNER_PALETTE: SpritePalette = {
  Y: [214, 176, 72, 255], // gold
  y: [170, 132, 50, 255], // gold in shadow
  A: [66, 98, 142, 255], // the faded azure field
  a: [52, 80, 120, 255], // a fold in it
  f: [98, 124, 160, 255], // a patch faded paler still
  R: [178, 44, 48, 255], // a ruby in the crown
  I: [70, 70, 80, 255], // the iron rod (on the icon)
};

/** The banner's cloth, 12 × 16: a gold hem, the crown on azure, ragged tails at its foot. */
export const BANNER_CLOTH_SPRITE: readonly string[] = [
  "YYYYYYYYYYYY",
  "yyyyyyyyyyyy",
  "AAaAAAAAAaAA",
  "AAaAAAAAAaAA",
  "AAyAAyyAAyAA",
  "AAYAAYYAAYAA",
  "AAYYAYYAYYAA",
  "AAYYYYYYYYAA",
  "AAYRYYYYRYAA",
  "AAyyyyyyyyAA",
  "AAaAAAAAAaAA",
  "AAaAAfAAAaAA",
  "AfaAAAAAfaAA",
  "AAaAAAAAAaAf",
  "AA.aAAAA.aAA",
  "A...aA....A.",
];

/** The banner's icon: its cloth hung from a rod with gold finials. */
export const BANNER_ICON_SPRITE: readonly string[] = [
  `Y${"I".repeat(14)}Y`,
  ...BANNER_CLOTH_SPRITE.slice(0, 15).map((row: string): string => `..${row}..`),
];

const PORTCULLIS_PALETTE: SpritePalette = {
  I: [96, 98, 108, 255], // a bar catching the light
  i: [62, 62, 70, 255], // its shadowed side
  H: [88, 90, 100, 255], // a cross bar
  h: [54, 54, 62, 255], // its underside
  R: [122, 84, 62, 255], // rust where the bars cross
  k: [150, 152, 160, 255], // a spike's point
};

const PORTCULLIS_ICON_SPRITE: readonly string[] = [
  ".Ii..Ii..Ii..Ii.",
  ".Ii..Ii..Ii..Ii.",
  "HRRHHRRHHRRHHRRH",
  "hRRhhRRhhRRhhRRh",
  ".Ii..Ii..Ii..Ii.",
  ".Ii..Ii..Ii..Ii.",
  ".Ii..Ii..Ii..Ii.",
  "HRRHHRRHHRRHHRRH",
  "hRRhhRRhhRRhhRRh",
  ".Ii..Ii..Ii..Ii.",
  ".Ii..Ii..Ii..Ii.",
  ".Ii..Ii..Ii..Ii.",
  "HRRHHRRHHRRHHRRH",
  ".Ii..Ii..Ii..Ii.",
  ".ii..ii..ii..ii.",
  "..k...k...k...k.",
];

const ARMOR_PALETTE: SpritePalette = {
  p: [150, 40, 40, 255], // the plume
  P: [196, 64, 58, 255], // the plume, lit
  s: [108, 114, 124, 255], // steel in shadow
  S: [170, 178, 188, 255], // polished steel
  k: [30, 30, 36, 255], // the visor's slit
  t: [52, 80, 120, 255], // the tabard (the banner's azure)
  T: [66, 98, 142, 255],
  Y: [214, 176, 72, 255], // the crown on the tabard
  g: [92, 96, 104, 255], // gauntlets
  w: [110, 74, 46, 255], // the oak stand
};

const ARMOR_ICON_SPRITE: readonly string[] = [
  ".......pp.......",
  "......pPPp......",
  "......sSSs......",
  ".....sSSSSs.....",
  ".....SkkkkS.....",
  ".....sSSSSs.....",
  "...sSssSSssSs...",
  "..sSSStTTtSSSs..",
  "..sSs.tTTt.sSs..",
  "..sS..tYYt..Ss..",
  "..gg..tTTt..gg..",
  "......tTTt......",
  "......sS.Ss.....",
  "......sS.Ss.....",
  ".....sSS.SSs....",
  "...wwwwwwwwww...",
];

const WEAPON_RACK_PALETTE: SpritePalette = {
  o: [150, 104, 62, 255], // the oak rack
  O: [110, 74, 46, 255], // its feet
  h: [124, 86, 50, 255], // the spear's and the axe's hafts
  s: [150, 156, 166, 255], // steel
  S: [196, 202, 210, 255], // a blade catching the light
  g: [200, 164, 70, 255], // the sword's brass hilt
  b: [86, 58, 38, 255], // its leather grip
};

const WEAPON_RACK_ICON_SPRITE: readonly string[] = [
  "....s...........",
  "...sSs......s...",
  ".o..h...gg..sso.",
  ".oooh..gbgo.ssoo",
  ".o..h..ggg..h.o.",
  ".o..h...S...h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...Ss..h.o.",
  ".o..h...s...h.o.",
  ".oooooooooooooo.",
  ".o............o.",
  ".O............O.",
];

export function renderIvySprite(): IPixelImage {
  return rasterizeSprite(IVY_SPRITE, IVY_PALETTE);
}

export function renderCobwebSprite(): IPixelImage {
  return rasterizeSprite(COBWEB_SPRITE, COBWEB_PALETTE);
}

export function renderBannerClothSprite(): IPixelImage {
  return rasterizeSprite(BANNER_CLOTH_SPRITE, BANNER_PALETTE);
}

/** The castle blocks' icons drawn as sprites, by item type id (the cubes are their faces). */
export const FORTRESS_SPRITES = {
  iron_portcullis: (): IPixelImage => rasterizeSprite(PORTCULLIS_ICON_SPRITE, PORTCULLIS_PALETTE),
  heraldic_banner: (): IPixelImage => rasterizeSprite(BANNER_ICON_SPRITE, BANNER_PALETTE),
  suit_of_armor: (): IPixelImage => rasterizeSprite(ARMOR_ICON_SPRITE, ARMOR_PALETTE),
  weapon_rack: (): IPixelImage => rasterizeSprite(WEAPON_RACK_ICON_SPRITE, WEAPON_RACK_PALETTE),
  ivy: renderIvySprite,
  cobweb: renderCobwebSprite,
} as const;
