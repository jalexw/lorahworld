// fountain-block-profile.ts
//
// The water fountain's measurements and colours as data (see
// fountain-block-appearance.ts, which turns them into geometry): the stone's
// and the water's colours, the two geometry groups, how far out and how high
// the basin, its pool, the bowl, the spout and the jet stand — the heights
// the fountain spray (`../life/fountain-spray/`) throws its drops between —
// and the lathe profiles the stone is turned from, with the stone's paint by
// height. Pure.

import { Color } from "three";

/** The stone: the basin's pale limestone, its lighter lip, the moss at its foot. */
export const FOUNTAIN_STONE_COLOR = "#C9C1B2" as const satisfies string;
export const FOUNTAIN_LIP_COLOR = "#E2DCCF" as const satisfies string;
export const FOUNTAIN_SHADE_COLOR = "#A39A8B" as const satisfies string;
export const FOUNTAIN_MOSS_COLOR = "#7E9A5A" as const satisfies string;
/** The water: a clear blue-green, a little brighter where it falls. */
export const FOUNTAIN_WATER_COLOR = "#8FD3E8" as const satisfies string;
export const FOUNTAIN_WATER_OPACITY = 0.62 as const satisfies number;

/** The fountain's geometry groups: the stone first, then the water. */
export const FOUNTAIN_STONE_GROUP = 0;
export const FOUNTAIN_WATER_GROUP = 1;

/** The basin: how far out its rim reaches, how high it stands, and its pool. */
export const FOUNTAIN_BASIN_RADIUS = 0.48 as const satisfies number;
export const FOUNTAIN_BASIN_HEIGHT = 0.36 as const satisfies number;
export const FOUNTAIN_POOL_RADIUS = 0.4 as const satisfies number;
export const FOUNTAIN_POOL_HEIGHT = 0.31 as const satisfies number;
/** The bowl on the pedestal: its rim, and the water in it. */
export const FOUNTAIN_BOWL_RADIUS = 0.24 as const satisfies number;
export const FOUNTAIN_BOWL_HEIGHT = 0.7 as const satisfies number;
/** Where the jet leaves the spout, and how high it stands over it (the spray climbs on). */
export const FOUNTAIN_SPOUT_HEIGHT = 0.86 as const satisfies number;
export const FOUNTAIN_JET_TOP = 0.98 as const satisfies number;

/** Segments round the lathes: enough to read round, few enough to stay crisp. */
export const FOUNTAIN_SEGMENTS = 16;

/**
 * The basin's profile (radius, height): out across its underside, up the
 * outer wall to a rolled lip, and down the inner wall to the pool's floor.
 */
export const BASIN_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.44, 0],
  [0.46, 0.04],
  [0.45, 0.28],
  [FOUNTAIN_BASIN_RADIUS, 0.31],
  [FOUNTAIN_BASIN_RADIUS, FOUNTAIN_BASIN_HEIGHT],
  [0.43, FOUNTAIN_BASIN_HEIGHT],
  [FOUNTAIN_POOL_RADIUS + 0.005, 0.32],
  [FOUNTAIN_POOL_RADIUS, 0.1],
  [0, 0.1],
];

/**
 * The pedestal and its bowl: a stem with a moulded foot and a fluted
 * shaft, flaring into the bowl's underside out to its rim, and down into
 * its hollow.
 */
export const PEDESTAL_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0.1],
  [0.13, 0.1],
  [0.13, 0.15],
  [0.09, 0.19],
  [0.075, 0.5],
  [0.1, 0.56],
  [0.19, 0.62],
  [FOUNTAIN_BOWL_RADIUS, 0.67],
  [FOUNTAIN_BOWL_RADIUS, 0.72],
  [0.2, 0.72],
  [0.18, FOUNTAIN_BOWL_HEIGHT - 0.04],
  [0, FOUNTAIN_BOWL_HEIGHT - 0.04],
];

/** The spout: a slim stem rising from the bowl to a bud the jet leaves from. */
export const SPOUT_PROFILE: readonly (readonly [number, number])[] = [
  [0, 0.66],
  [0.05, 0.66],
  [0.035, 0.72],
  [0.03, 0.8],
  [0.045, 0.83],
  [0, FOUNTAIN_SPOUT_HEIGHT],
];

/**
 * How the water spills over the bowl's lip: in this many thin streams round
 * it, each this wide (radians round the bowl) — a whole sheet up close read
 * as a glass skirt over the basin.
 */
export const FOUNTAIN_SPILL_STREAMS = 8 as const satisfies number;
export const FOUNTAIN_SPILL_STREAM_ANGLE = 0.16 as const satisfies number;

/**
 * Each stream spilling over the bowl's lip, falling outward into
 * the basin's pool (an open lathe, seen from both sides).
 */
export const SPILL_PROFILE: readonly (readonly [number, number])[] = [
  [FOUNTAIN_BOWL_RADIUS + 0.01, 0.725],
  [FOUNTAIN_BOWL_RADIUS + 0.035, 0.66],
  [FOUNTAIN_BOWL_RADIUS + 0.06, 0.52],
  [FOUNTAIN_BOWL_RADIUS + 0.085, FOUNTAIN_POOL_HEIGHT],
];

const LIP = new Color(FOUNTAIN_LIP_COLOR);
const STONE = new Color(FOUNTAIN_STONE_COLOR);
const SHADE = new Color(FOUNTAIN_SHADE_COLOR);
const MOSS = new Color(FOUNTAIN_MOSS_COLOR);

/** The stone's colour at a point: moss creeping up its foot, shade inside, the lip lighter. */
export function fountainStoneColorAt(x: number, y: number, z: number): readonly [number, number, number] {
  const radius: number = Math.hypot(x, z);
  let color: Color;
  if (y >= FOUNTAIN_BASIN_HEIGHT - 0.04 && radius > FOUNTAIN_POOL_RADIUS) {
    color = LIP;
  } else if (y < 0.06 && radius > 0.4) {
    color = MOSS;
  } else if (radius <= FOUNTAIN_POOL_RADIUS + 0.01 && y < FOUNTAIN_BASIN_HEIGHT && radius > 0.14) {
    // The inside of the basin, under the water
    color = SHADE;
  } else {
    color = STONE;
  }
  return [color.r, color.g, color.b];
}
