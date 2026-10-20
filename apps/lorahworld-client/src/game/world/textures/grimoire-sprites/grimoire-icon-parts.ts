// grimoire-sprites/grimoire-icon-parts.ts
//
// The pieces every grimoire icon is drawn from: one closed book seen a
// little from the side — the front cover with its spine, a highlit edge and
// metal corner fittings, the page block showing past its fore-edge and
// foot, the back cover behind, and a clasp strapped across — and the
// emblems tooled on the covers, each stamped in the middle of the cover.
//
// Palette keys: `o` the outline, `b` / `B` / `d` the cover and its lit and
// shaded edges, `s` / `S` the spine and its bands (and the corner
// fittings), `P` / `Q` the pages and their lines, `k` / `K` the clasp,
// `e` / `E` / `f` the emblem, `z` the book's own marks (see
// `grimoire-icon-recipes.ts`).

/** The shared closed book. */
export const GRIMOIRE_BOOK: readonly string[] = [
  "oooooooooooooo..",
  "ossBBBBBBBBBdo..",
  "ossBSbbbbbbSdoPo",
  "oSSBbbbbbbbbdoQo",
  "ossBbbbbbbbbdoPo",
  "ossBbbbbbbbbdoQo",
  "ossBbbbbbbbKKKKo",
  "ossBbbbbbbbkkkko",
  "ossBbbbbbbbbdoPo",
  "ossBbbbbbbbbdoQo",
  "oSSBbbbbbbbbdoPo",
  "ossBSbbbbbbSdoQo",
  "ossddddddddddoPo",
  "ooooooooooooooQo",
  "...PQPPQPPQPPQPo",
  "...ooooooooooooo",
];

/** Where an emblem's 7×7 stamp sits on the cover: its top-left pixel. */
export const GRIMOIRE_EMBLEM_TOP = 3;
export const GRIMOIRE_EMBLEM_LEFT = 4;

export const grimoireEmblems = [
  "flame",
  "spiral",
  "tornado",
  "crack",
  "flower",
  "eye",
  "star",
  "bolt",
  "snowflake",
  "compass",
] as const;

export type GrimoireEmblem = (typeof grimoireEmblems)[number];

/** The emblems, 7×7 each (`.` leaves the cover showing). */
export const GRIMOIRE_EMBLEMS: Record<GrimoireEmblem, readonly string[]> = {
  flame: ["...E...", "..eE...", "..eEe..", ".eEfEe.", ".eEffe.", ".eEfEe.", "..eee.."],
  spiral: [".eeeee.", "e.....e", "e.eee.e", "e.e.e.e", "e.e...e", "e..eee.", ".e....."],
  tornado: ["eeeeeee", ".EEEEE.", ".eeeee.", "..EEE..", "...ee..", "...E...", "..e...."],
  crack: ["..f....", "..ff...", "...f...", "..ff...", ".ff.f..", "....ff.", ".....f."],
  flower: ["..EEE..", ".EEfEE.", ".EfffE.", ".EEfEE.", "..EEE..", "...e...", "..ee..."],
  eye: [".......", "..eee..", ".eEEEe.", "eEffEEe", "eEffEEe", ".eEEEe.", "..eee.."],
  star: ["...e...", ".e.E.e.", "..EEE..", "eEEfEEe", "..EEE..", ".e.E.e.", "...e..."],
  bolt: ["....ee.", "...eE..", "..eE...", ".eEEEe.", "...Ee..", "..Ee...", ".e....."],
  snowflake: ["...E...", ".e.E.e.", "..eEe..", "EEEfEEE", "..eEe..", ".e.E.e.", "...E..."],
  compass: ["..eee..", ".e.E.e.", "e..E..e", "e.EfE.e", "e..e..e", ".e...e.", "..eee.."],
};
