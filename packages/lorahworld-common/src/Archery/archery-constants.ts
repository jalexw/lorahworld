// Shared archery tuning. The server simulation is the authority; the client
// reads these too (to pace the draw it animates and to extrapolate arrows in
// flight), so they live in the common package like the combat constants.

/**
 * Downward acceleration (world units per second squared) on an arrow in
 * flight — gentler than the pull on bodies and dropped items, so a shot
 * arcs visibly at range without dropping out of the sky. The Sharpshooter
 * skill weakens it further.
 */
export const ARROW_GRAVITY = 9 as const satisfies number;

/** Collision radius of an arrow (much finer than a spell's orb). */
export const ARROW_HIT_RADIUS = 0.15 as const satisfies number;

/** An arrow that has hit nothing by now is gone. */
export const ARROW_LIFETIME_SECONDS = 6 as const satisfies number;

/**
 * The least of a full draw a release must reach to loose an arrow at all;
 * letting go sooner just lowers the bow, and no arrow is spent.
 */
export const BOW_MIN_DRAW_FRACTION = 0.25 as const satisfies number;

/**
 * The share of a bow's full arrow speed a barely drawn shot flies at; speed
 * climbs linearly from here to the full speed at full draw.
 */
export const BOW_MIN_ARROW_SPEED_FRACTION = 0.4 as const satisfies number;

/** Horizontal angle between the arrows of a volley. */
export const VOLLEY_SPREAD_RADIANS = 0.08 as const satisfies number;

/**
 * However many draw-speed skills stack, a draw never takes less than this
 * share of the bow's own draw time.
 */
export const MIN_BOW_DRAW_TIME_MULTIPLIER = 0.25 as const satisfies number;
