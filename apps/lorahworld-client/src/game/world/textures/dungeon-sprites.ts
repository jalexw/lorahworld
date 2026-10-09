// dungeon-sprites.ts
//
// The hotbar icons of the dungeons' shaped blocks (their items live in the
// common package's dungeon-item-types.ts beside the walls and the
// drawbridge planks, whose icons are plain block faces). The demonstone
// stairs and battlement are cut from the demonstone's own face like the
// stone bricks' (masonry-sprites.ts), the railing from the drawbridge's
// planks — two posts and their rails —, the carpet a strip of its own
// velvet; the banner and the throne are hand-drawn palette sprites in their
// blocks' colours: the black war banner on its iron standard with the
// Demon King's horned sigil, and the horned, crimson-cushioned throne seen
// from the front.

import type { IPixelImage } from "./pixel-textures";
import {
  BATTLEMENT_MASK,
  STAIRS_MASK,
  cutBlockFaceSilhouette,
} from "./masonry-sprites";
import { rasterizeSprite, type SpritePalette } from "./sprite-raster";

/** Two posts and the two rails between them, in profile. */
const RAILING_MASK: readonly string[] = [
  "................",
  ".##..........##.",
  ".##..........##.",
  "################",
  "################",
  ".##..........##.",
  ".##..........##.",
  ".##..........##.",
  "################",
  "################",
  ".##..........##.",
  ".##..........##.",
  ".##..........##.",
  ".##..........##.",
  ".##..........##.",
  ".##..........##.",
];

/** A runner of carpet lying flat, seen edge on: the bottom few rows. */
const CARPET_MASK: readonly string[] = [
  ...Array.from({ length: 10 }, (): string => "................"),
  ...Array.from({ length: 6 }, (): string => "################"),
];

const BANNER_SPRITE: readonly string[] = [
  "................",
  ".iiiiiiiiiiiiii.",
  ".i.kkkkkkkkkkk..",
  ".i.kKKKKKKKKKk..",
  ".i.kKKrKKKrKKk..",
  ".i.kKKrKKKrKKk..",
  ".i.kKKKrrrKKKk..",
  ".i.kKKKrRrKKKk..",
  ".i.kKKKrrrKKKk..",
  ".i.kKKKKrKKKKk..",
  ".i.kKKKKKKKKKk..",
  ".i.kKKKKKKKKKk..",
  ".i.kKKKKkKKKKk..",
  ".i.kKKKk.kKKKk..",
  ".i.kKKk...kKKk..",
  ".i..............",
];

/** The banner's palette, matching its block's black cloth. */
export const BANNER_PALETTE: SpritePalette = {
  i: [74, 74, 84, 255], // the iron standard and its crossbar
  k: [20, 14, 18, 255], // the cloth's dark hem
  K: [34, 24, 30, 255], // the black cloth
  r: [168, 28, 40, 255], // the crimson sigil
  R: [220, 56, 52, 255], // the sigil's glowing heart
};

const THRONE_SPRITE: readonly string[] = [
  ".h............h.",
  ".hh..........hh.",
  "..hssssssssssh..",
  "...sSSSSSSSSs...",
  "...sSccccccSs...",
  "...sSccccccSs...",
  "...sSccccccSs...",
  "...sSccccccSs...",
  ".ssssccccccssss.",
  ".sSSSccccccSSSs.",
  ".sSSSSSSSSSSSSs.",
  ".ssssssssssssss.",
  "..sS........Ss..",
  "..sS........Ss..",
  "..ss........ss..",
  "................",
];

/** The throne's palette, matching its block's black stone and crimson cushion. */
export const THRONE_PALETTE: SpritePalette = {
  h: [210, 196, 170, 255], // the horns, bone pale
  s: [28, 22, 26, 255], // the stone's shadowed edges
  S: [52, 42, 46, 255], // the black stone
  c: [150, 26, 40, 255], // the crimson cushion
};

/** The dungeons' shaped block icons, by item type id. */
export const DUNGEON_SPRITES = {
  demonstone_stairs: (): IPixelImage => cutBlockFaceSilhouette("CASTLE_WALL", STAIRS_MASK),
  demonstone_battlement: (): IPixelImage =>
    cutBlockFaceSilhouette("CASTLE_WALL", BATTLEMENT_MASK),
  drawbridge_railing: (): IPixelImage => cutBlockFaceSilhouette("DRAWBRIDGE", RAILING_MASK),
  royal_carpet: (): IPixelImage => cutBlockFaceSilhouette("ROYAL_CARPET", CARPET_MASK),
  demon_banner: (): IPixelImage => rasterizeSprite(BANNER_SPRITE, BANNER_PALETTE),
  demon_throne: (): IPixelImage => rasterizeSprite(THRONE_SPRITE, THRONE_PALETTE),
} as const;
