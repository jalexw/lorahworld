// town-hall-roof.ts
//
// The town hall's top half (see `town-hall-model.ts`, whose legend and
// columns and rows these layers share): the slate roof, sloping to the
// north and south from a stone ridge between brick gables, a chimney
// outside each of them, and the clock tower rising through its south slope
// over the door — five blocks square, its front brick between stone quoins
// with a glazed light in it, a carved stone clock face to the street and to
// either side, then a carved cornice, an
// open belfry with a lantern burning in it, and a stepped stone spire
// with a post at its tip.

const EMPTY_ROW = "..............." as const;
const CHIMNEYS = "K.............K" as const;
const GABLES = ".K...........K." as const;
const CHIMNEY_GABLES = "KK...........KK" as const;
const SLOPE_N = ".nnnnnnnnnnnnn." as const;
const RAFTERS = ".KPPPPPPPPPPPK." as const;
/** The south slope and its rafters, the tower standing through them. */
const SLOPE_S = ".ssssB...Bssss." as const;
const RAFTERS_S = ".KPPPB...BPPPK." as const;
const TOWER_WALL = ".....BKKKB....." as const;
const TOWER_SIDES = ".....B...B....." as const;
/** The tower's back wall, between the gables. */
const TOWER_BACK = ".K...BBBBB...K." as const;

/** The same row `count` times. */
function repeat(row: string, count: number): string[] {
  return Array.from({ length: count }, () => row);
}

/** The belfry's corner pillars, what hangs between them in the middle, and the chimneys behind. */
function belfryLayer(middle: string): string[] {
  return [
    ...repeat(EMPTY_ROW, 5),
    CHIMNEYS,
    TOWER_SIDES,
    EMPTY_ROW,
    middle,
    EMPTY_ROW,
    TOWER_SIDES,
    EMPTY_ROW,
    EMPTY_ROW,
  ];
}

/** A step of the spire, `half` blocks out from its middle: stairs down on all four sides of a solid core. */
function spireLayer(half: number): string[] {
  const pad: string = ".".repeat(7 - half);
  const side: string = `${pad}w${"B".repeat(2 * half - 1)}e${pad}`;
  return [
    ...repeat(EMPTY_ROW, 8 - half),
    `${pad}${"n".repeat(2 * half + 1)}${pad}`,
    ...repeat(side, 2 * half - 1),
    `${pad}${"s".repeat(2 * half + 1)}${pad}`,
    ...repeat(EMPTY_ROW, 4 - half),
  ];
}

export const TOWN_HALL_ROOF_LAYERS: readonly (readonly string[])[] = [
  // The eaves, the floor of the tower's upper room over the balcony door
  [
    SLOPE_N,
    RAFTERS,
    ...repeat(GABLES, 3),
    CHIMNEY_GABLES,
    TOWER_BACK,
    ".K...BPPPB...K.",
    ".K...BPPPB...K.",
    ".KPPPBPPPBPPPK.",
    ".ssssBKKKBssss.",
    EMPTY_ROW,
    EMPTY_ROW,
  ],
  // Each course of stairs a block in from the last; the tower's light
  [
    EMPTY_ROW,
    SLOPE_N,
    RAFTERS,
    ...repeat(GABLES, 2),
    CHIMNEY_GABLES,
    TOWER_BACK,
    ".K...B...B...K.",
    RAFTERS_S,
    SLOPE_S,
    ".....BKSKB.....",
    EMPTY_ROW,
    EMPTY_ROW,
  ],
  [
    ...repeat(EMPTY_ROW, 2),
    SLOPE_N,
    RAFTERS,
    GABLES,
    CHIMNEY_GABLES,
    TOWER_BACK,
    RAFTERS_S,
    SLOPE_S,
    TOWER_SIDES,
    TOWER_WALL,
    EMPTY_ROW,
    EMPTY_ROW,
  ],
  // ...the clock faces
  [
    ...repeat(EMPTY_ROW, 3),
    SLOPE_N,
    RAFTERS,
    CHIMNEY_GABLES,
    ".KPPPBBBBBPPPK.",
    SLOPE_S,
    ".....c...c.....",
    TOWER_SIDES,
    ".....BKcKB.....",
    EMPTY_ROW,
    EMPTY_ROW,
  ],
  // The ridge
  [
    ...repeat(EMPTY_ROW, 4),
    SLOPE_N,
    "KBBBBBBBBBBBBBK",
    ".ssssBBBBBssss.",
    ...repeat(TOWER_SIDES, 3),
    TOWER_WALL,
    EMPTY_ROW,
    EMPTY_ROW,
  ],
  // The cornice under the belfry, and the belfry
  [...repeat(EMPTY_ROW, 5), CHIMNEYS, ...repeat(".....ccccc.....", 5), EMPTY_ROW, EMPTY_ROW],
  belfryLayer(".......l......."),
  belfryLayer(EMPTY_ROW).map((row) => (row === CHIMNEYS ? EMPTY_ROW : row)),
  // The spire, and the post at its tip
  spireLayer(3),
  spireLayer(2),
  spireLayer(1),
  [...repeat(EMPTY_ROW, 8), ".......B.......", ...repeat(EMPTY_ROW, 4)],
  [...repeat(EMPTY_ROW, 8), ".......f.......", ...repeat(EMPTY_ROW, 4)],
];
