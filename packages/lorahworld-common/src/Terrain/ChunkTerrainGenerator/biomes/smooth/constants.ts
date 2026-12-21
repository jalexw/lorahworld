// constants.ts
//
// The tuning of the biome_v2 generator — the smooth-ground variant of the
// biome world: the same climates, biomes, trees and structures as
// biome_v1, on rolling heightfield ground with water standing in the
// hollows. Exported so the wiki can quote them.

// Generator ids must pass the base64url id schema (no length of 4n + 1).
export const SMOOTH_BIOMES_TERRAIN_GENERATOR_ID = "biome_v2" as const;

/**
 * The height of the sea's surface (and of every lake: water fills
 * whatever ground dips beneath it). Just under the spawn plaza, so the
 * lowest land stands a little proud of the water.
 */
export const SEA_LEVEL = -0.3 as const satisfies number;

/**
 * How the sea bed falls away below the shore, from the elevation field's
 * level `c` < 0 (depth `d` = -c, 0 at the shore, 2 at the deepest): the
 * bed lies `d * OCEAN_FLOOR_SLOPE + d² * OCEAN_FLOOR_CURVE` below the
 * shore line — a band of shallows wading-deep along every coast, then
 * deep water a body sinks in, over six blocks deep at its deepest.
 */
export const OCEAN_FLOOR_SLOPE = 1.2 as const satisfies number;
export const OCEAN_FLOOR_CURVE = 1.0 as const satisfies number;

/**
 * The hills over the broad shape of the land: noise periods in world
 * units, amplitudes in blocks — how high the crests rise (the valleys dip
 * HILL_VALLEY_DEPTH of that, and in the lowlands can hold a lake). How
 * much of their height a region gets is its hilliness (below); they fade
 * out over the lowest land (up to HILLS_FULL_LEVEL) so the coasts stay
 * gentle.
 */
export const HILL_OCTAVES: readonly { period: number; amplitude: number }[] = [
  { period: 52, amplitude: 7.5 },
  { period: 23, amplitude: 2.4 },
];
export const HILLS_FULL_LEVEL = 1.2 as const satisfies number;

/**
 * How far each hill octave's noise is pushed towards its extremes: its
 * middle HILL_CONTRAST either side of 0.5 is stretched over the whole
 * range (a smoothstep), so crests round off and valleys flatten.
 */
export const HILL_CONTRAST = 0.4 as const satisfies number;

/** How deep the hills' valleys dip below the broad shape, as a share of how high their crests rise. */
export const HILL_VALLEY_DEPTH = 0.35 as const satisfies number;

/**
 * Hilliness: a slow noise field (periods in world units) cutting the land
 * into hill country and gentler lowland. Below HILLINESS_GENTLE the hills
 * keep only HILLINESS_MIN of their height; above HILLINESS_HILLY all of it.
 */
export const HILLINESS_OCTAVES: readonly { period: number; amplitude: number }[] = [
  { period: 230, amplitude: 0.7 },
  { period: 90, amplitude: 0.3 },
];
export const HILLINESS_GENTLE = 0.36 as const satisfies number;
export const HILLINESS_HILLY = 0.62 as const satisfies number;
export const HILLINESS_MIN = 0.15 as const satisfies number;

/**
 * Fine rolling detail over everything: noise periods in world units,
 * amplitudes in blocks (either way of the ground). Laid, like the hills,
 * on rotated axes so its lattice never lines up with the chunks'.
 */
export const GROUND_DETAIL_OCTAVES: readonly { period: number; amplitude: number }[] = [
  { period: 19, amplitude: 0.6 },
  { period: 7, amplitude: 0.2 },
];

/** How much of the rolling detail the sea bed and the shore keep (the rest grows in with the land). */
export const SHORE_DETAIL_FRACTION = 0.35 as const satisfies number;

/**
 * The mountains, growing in from MOUNTAIN_RIDGE_START to MOUNTAIN_RIDGE_FULL
 * height levels of the elevation field: their hills rise up to
 * MOUNTAIN_HILL_SCALE times as high (whatever the region's hilliness), and
 * crags run over them — ridged fractal noise whose first octave has this
 * period (world units), up to MOUNTAIN_RIDGE_HEIGHT blocks high.
 */
export const MOUNTAIN_HILL_SCALE = 1.4 as const satisfies number;
export const MOUNTAIN_RIDGE_PERIOD = 41 as const satisfies number;
export const MOUNTAIN_RIDGE_HEIGHT = 3 as const satisfies number;
export const MOUNTAIN_RIDGE_START = 4 as const satisfies number;
export const MOUNTAIN_RIDGE_FULL = 9 as const satisfies number;

/**
 * The spawn plaza is level ground at the natural height of the land around
 * it (to a whole block), never lower than SPAWN_PLAZA_MIN_HEIGHT — just
 * above the sea — blending out into the land over SPAWN_PLAZA_BLEND world
 * units, so in hill country it is a terrace among the hills, not a pit.
 */
export const SPAWN_PLAZA_MIN_HEIGHT = 0 as const satisfies number;
export const SPAWN_PLAZA_BLEND = 14 as const satisfies number;

/**
 * The starting lands: however the sea lies, the ground within
 * STARTING_LAND_RADIUS world units of the spawn plaza stands at least
 * STARTING_LAND_MIN_HEIGHT above the water (rolling gently up to
 * STARTING_LAND_ROLL higher), sloping back down to the
 * natural sea bed over the last STARTING_LAND_FADE units — so no world
 * starts its players on a speck of an island in water deep enough to
 * drown in.
 */
export const STARTING_LAND_RADIUS = 40 as const satisfies number;
export const STARTING_LAND_FADE = 16 as const satisfies number;
export const STARTING_LAND_MIN_HEIGHT = 0.15 as const satisfies number;
/** How much higher than that the raised ground rolls, at most. */
export const STARTING_LAND_ROLL = 0.9 as const satisfies number;

/**
 * A camp or a totem is raised only on dry ground at least this far above
 * the water, rising no more than FIXED_STRUCTURE_MAX_RISE across its
 * chunk; the ground under its clearing is then levelled to the height at
 * its anchor. A castle needs its whole footprint this far above the water.
 */
export const STRUCTURE_MIN_HEIGHT_ABOVE_WATER = 0.6 as const satisfies number;
export const FIXED_STRUCTURE_MAX_RISE = 4 as const satisfies number;

/**
 * How far (world units) beyond a levelled clearing the ground slopes back
 * to its natural height. Less than a chunk, so only a structure's own
 * chunk and its neighbours are ever levelled by it.
 */
export const STRUCTURE_LEVEL_BLEND = 3.5 as const satisfies number;

/**
 * A village follows its land (see `@/Villages`' `village-elevation.ts`),
 * and is raised only where it can: all of its land dry, rising no more than
 * VILLAGE_MAX_RISE blocks from its lowest to its highest, and no more than
 * VILLAGE_MAX_STEP_RISE from one sample of its sketch to the next
 * (`VILLAGE_SKETCH_STEP` cells on) — about the steepest its own ground
 * climbs (`VILLAGE_GROUND_MAX_SLOPE`); a scarp it does not follow. Beyond its footprint its ground blends back to the land over
 * VILLAGE_LEVEL_BLEND world units (under a chunk, less the apron's vertex,
 * so a tile only ever needs the villages of its 3 × 3 neighbourhood).
 */
export const VILLAGE_MAX_RISE = 10 as const satisfies number;
export const VILLAGE_MAX_STEP_RISE = 2.2 as const satisfies number;
export const VILLAGE_LEVEL_BLEND = 7 as const satisfies number;

/**
 * How much of their height the hills keep in the middle of a village:
 * enough for its streets to climb, not so much that nothing could be built
 * on their flanks. They grow back to all of it from VILLAGE_HILL_INSET
 * world units inside its footprint's edge to VILLAGE_HILL_FADE beyond it
 * (at most a chunk, less the apron's vertex).
 */
export const VILLAGE_HILL_SCALE = 0.35 as const satisfies number;
export const VILLAGE_HILL_INSET = 5 as const satisfies number;
export const VILLAGE_HILL_FADE = 9 as const satisfies number;

/**
 * The hills give way to a castle: flat across its footprint and
 * CASTLE_HILL_MARGIN world units beyond, rising back over the next
 * CASTLE_HILL_FADE. Together less than a chunk (less the apron's vertex),
 * so a tile only ever needs the castles of its 3 × 3 neighbourhood.
 */
export const CASTLE_HILL_MARGIN = 2 as const satisfies number;
export const CASTLE_HILL_FADE = 7 as const satisfies number;

/**
 * Soft biome borders (`biome-blend.ts`): each block column takes its
 * surface from the chunk a warped copy of its position lands in. The warp
 * is smooth value noise on turned axes — each octave's period in world
 * units, its amplitude the most it moves a column either way, in blocks
 * (value noise rarely nears it: an octave moves a column about 0.4 of it
 * on average) — plus up to BIOME_BLEND_JITTER blocks either way of
 * per-column scatter, so biomes interleave in tongues, islands and
 * speckles over a few blocks rather than meeting along a chunk's edge.
 * Kept under a chunk, so a column only ever borrows from its own chunk's
 * neighbours.
 */
export const BIOME_BLEND_WARP_OCTAVES: readonly { period: number; amplitude: number }[] = [
  { period: 13, amplitude: 5 },
  { period: 5, amplitude: 2 },
];
export const BIOME_BLEND_JITTER = 1.2 as const satisfies number;

/**
 * The ice's own, wilder warp where a frozen sea meets open water: a
 * finer, stronger second octave breaks the ice's edge into floes drifting
 * off it and open leads cutting into it.
 */
export const ICE_FLOE_WARP_OCTAVES: readonly { period: number; amplitude: number }[] = [
  { period: 10, amplitude: 3.5 },
  { period: 3.5, amplitude: 3.5 },
];
export const ICE_FLOE_JITTER = 1 as const satisfies number;

// Decorrelate the detail and ridge noise from the elevation field
export const GROUND_DETAIL_SEED_OFFSET = 0xde7a_11ed;
export const HILL_SEED_OFFSET = 0x4111_5eed;
export const HILLINESS_SEED_OFFSET = 0x4111_1e55;
export const MOUNTAIN_RIDGE_SEED_OFFSET = 0x41d6_e5ed;
export const BIOME_BLEND_SEED_OFFSET = 0xb1e2_d5ed;
export const ICE_FLOE_SEED_OFFSET = 0x1cef_10e5;
