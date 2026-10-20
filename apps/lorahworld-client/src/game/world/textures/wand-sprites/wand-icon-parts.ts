// wand-sprites/wand-icon-parts.ts
//
// The pieces every wand icon is drawn from: one shaft on the diagonal —
// shorter and thinner than a staff's (`public/items/*_staff.png`), two
// pixels wide, a metal collar at the top, a wrapped grip and a knob of a
// pommel — and the tips the wands are capped with, each laid over the top
// rows of the shaft.
//
// Palette keys: `w` / `W` the wood and its shaded side, `g` / `G` the grip,
// `p` the pommel, `k` the collar (and anything metal or rooty holding the
// tip), `t` / `m` / `l` / `c` the tip's outline, body, highlight and core,
// `x` the wand's own accent (see `wand-icon-recipes.ts`).

/** The shared shaft, grip at the bottom left, collar at the top right. */
export const WAND_SHAFT: readonly string[] = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "........kk......",
  ".......wW.......",
  "......wW........",
  ".....wW.........",
  "....gG..........",
  "...gG...........",
  "..pp............",
  "..p.............",
  "................",
  "................",
];

export const wandTipShapes = [
  "crystal",
  "shard",
  "orb",
  "feather",
  "pebble",
  "bud",
] as const;

export type WandTipShape = (typeof wandTipShapes)[number];

/** Each tip, laid over the shaft's top seven rows (row 6 is the collar's). */
export const WAND_TIPS: Record<WandTipShape, readonly string[]> = {
  // A cut gem, point up along the wand
  crystal: [
    "................",
    ".............t..",
    "...........tlct.",
    "..........tlcmt.",
    ".........tlcmt..",
    ".........tmmt...",
    "................",
  ],
  // A splinter of ice with a smaller one jutting from its side
  shard: [
    "................",
    "..............t.",
    ".........t..tct.",
    "........tlttlmt.",
    ".........tlcmt..",
    ".........tmmt...",
    "................",
  ],
  // A round bead cradled by two prongs of the collar
  orb: [
    "................",
    "..........ttt...",
    ".........tlcmt..",
    ".........tccmt..",
    ".........tlmmt..",
    ".........kttt...",
    "..........k.....",
  ],
  // A feather bound on, its plume sweeping off up the wand's line
  feather: [
    "..............tl",
    "...........ttlmt",
    "..........tllcmt",
    ".........tlcmmt.",
    ".........lcmt...",
    "..........t.....",
    "........kk......",
  ],
  // A lumpy stone clutched in the wood's roots
  pebble: [
    "................",
    "................",
    "..........ttt...",
    ".........tlcmt..",
    ".........tlmmmt.",
    ".........ttmmt..",
    "........xkttt...",
  ],
  // A glowing bud opening between two leaves
  bud: [
    "................",
    "...........t....",
    "..........tct...",
    ".........xlcmt..",
    ".........tlmtx..",
    "..........tt....",
    "................",
  ],
};
