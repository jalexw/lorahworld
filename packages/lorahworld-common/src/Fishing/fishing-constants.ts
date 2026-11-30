// fishing-constants.ts
//
// The numbers fishing is tuned by (see `index.ts` for how it plays): how
// far a line is cast and how far it reaches before it snaps, how deep the
// water must be, how long a cast flies, how long fish take to bite and
// how long a bite lasts.

/** The farthest (horizontally, from the angler's feet) a line can be cast. */
export const FISHING_CAST_REACH = 14 as const satisfies number;

/** Water shallower than this at the float holds no fish worth the cast. */
export const FISHING_MIN_WATER_DEPTH = 0.4 as const satisfies number;

/**
 * A line out snaps once the angler is this far (horizontally) from their
 * float — walked off, swept away — and is lost with whatever was biting.
 */
export const FISHING_LINE_MAX_LENGTH = 22 as const satisfies number;

/** How far over the angler's feet the line leaves the rod: about the raised rod's tip. */
export const FISHING_ROD_TIP_HEIGHT_FRACTION = 0.95 as const satisfies number;

/** A cast's float flies for this long, plus a little more per block it is cast. */
export const FISHING_CAST_BASE_FLIGHT_SECONDS = 0.3 as const satisfies number;
export const FISHING_CAST_FLIGHT_SECONDS_PER_BLOCK = 0.04 as const satisfies number;

/** The first bite comes this long after the float lands, rolled between the two... */
export const FISH_BITE_MIN_WAIT_SECONDS = 6 as const satisfies number;
export const FISH_BITE_MAX_WAIT_SECONDS = 16 as const satisfies number;

/** ...and after a fish gets away, the next one this long after. */
export const FISH_REBITE_MIN_WAIT_SECONDS = 4 as const satisfies number;
export const FISH_REBITE_MAX_WAIT_SECONDS = 12 as const satisfies number;

/** However lucky and patient the angler, a bite never comes sooner than this. */
export const FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS = 2 as const satisfies number;

/** Rain (or snow) on the water draws fish to the surface: bites come this much sooner. */
export const FISH_BITE_RAIN_WAIT_MULTIPLIER = 0.75 as const satisfies number;

/** How long a biting fish stays on the hook for the angler to reel it in. */
export const FISH_BITE_WINDOW_SECONDS = 1.1 as const satisfies number;

/** Water at least this deep at the float counts as deep (bass and pufferfish). */
export const FISHING_DEEP_WATER_DEPTH = 2.5 as const satisfies number;

/** Snow or ice this near the float makes its water cold (salmon run there). */
export const FISHING_COLD_WATER_RADIUS = 8 as const satisfies number;
