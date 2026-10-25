// constants.ts
//
// The tuning of the biome_v1 generator: its height range, the noise fields
// (elevation, moisture, temperature) and the thresholds that cut those
// fields into climates. Exported so the wiki can quote them.

import type { INoiseOctave } from "../noise";

// Note: generator ids must satisfy the base64url terrain generator id schema,
// which (like base64url proper) rejects lengths of 4n+1 — hence "biome_v1"
// (8 chars), not "biomes_v1" (9).
export const BIOMES_TERRAIN_GENERATOR_ID = "biome_v1" as const;

/** All water is one level below the lowest land and stays flat */
export const OCEAN_HEIGHT_LEVEL = -1 as const satisfies number;
/**
 * Highest land level the generator will produce. The elevation field is
 * quantized in bands of a fixed width (see HEIGHT_LEVEL_BAND_COUNT), so
 * raising this ceiling only lets the peaks climb further — every level
 * below the old ceiling keeps exactly the footprint it had.
 */
export const MAX_LAND_HEIGHT_LEVEL = 16 as const satisfies number;
/** Land at or above this level belongs to the mountain biomes */
export const MOUNTAINS_MIN_HEIGHT_LEVEL = 5 as const satisfies number;
/** Land at or below this level bordering the ocean becomes a shore */
export const BEACH_MAX_HEIGHT_LEVEL = 1 as const satisfies number;


export const MIN_RAW_HEIGHT_LEVEL = -2;
/**
 * How many height levels the contrast-stretched elevation noise's [0, 1)
 * range is cut into. This is the band width the world has always used
 * (eleven bands over -2..8), kept fixed so the lowlands, shores and hills
 * of existing worlds do not move: noise beyond the eleventh band, which
 * used to clip into one flat plateau at level 8, now keeps stepping up
 * towards MAX_LAND_HEIGHT_LEVEL — the gradual mountains.
 */
export const HEIGHT_LEVEL_BAND_COUNT = 11 as const satisfies number;

// Noise periods are measured in chunks. Every field below is the world's
// original tuning stretched BIOME_NOISE_SCALE times (the same lattice
// values spread wider, so the world is the old one stretched, not a new
// design): at the original scale the median biome region was two chunks
// and two chunks in five bordered a different biome — a patchwork — while
// at 3× the median land region is 15-25 chunks and about one chunk in six
// sits on a border, with every biome still within a hundred chunks of the
// spawn (biome-scale.test.ts guards this). A period or amplitude change
// moves the heights of every ungenerated chunk, so an existing world must
// be regenerated (delete it from Manage Worlds) rather than extended.
export const BIOME_NOISE_SCALE = 3 as const satisfies number;

// Elevation: the large octave shapes continents and mountain ranges
// spanning many chunks, the small one adds local ledges and cliffs.
export const ELEVATION_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 12 * BIOME_NOISE_SCALE, amplitude: 0.6 },
  { period: 4 * BIOME_NOISE_SCALE, amplitude: 0.4 },
];

// Moisture varies slowly so deserts and forests form coherent regions
// rather than a per-chunk checkerboard.
export const MOISTURE_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 14 * BIOME_NOISE_SCALE, amplitude: 0.7 },
  { period: 5 * BIOME_NOISE_SCALE, amplitude: 0.3 },
];

// Temperature varies slowest of all: climates are continents-wide bands of
// cold, temperate and hot, with just enough fine detail that their edges
// wander rather than run straight.
export const TEMPERATURE_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 18 * BIOME_NOISE_SCALE, amplitude: 0.75 },
  { period: 6 * BIOME_NOISE_SCALE, amplitude: 0.25 },
];

// Spookiness varies as slowly as temperature: a serene region blossoms
// with cherry groves and a spooky one withers into dead forest, each wide
// enough to wander through.
export const SPOOKINESS_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 16 * BIOME_NOISE_SCALE, amplitude: 0.75 },
  { period: 5 * BIOME_NOISE_SCALE, amplitude: 0.25 },
];

/** Moisture below this is dry (desert / tundra); at or above FOREST_MIN it is wet. */
export const DESERT_MAX_MOISTURE = 0.42 as const satisfies number;
export const FOREST_MIN_MOISTURE = 0.58 as const satisfies number;

/**
 * Temperature below this is a cold climate (snow, ice, tundra and taiga);
 * at or above HOT_MIN it is hot (desert, savanna and jungle); in between it
 * is temperate — the plains, forests and deserts the world started with.
 */
export const COLD_MAX_TEMPERATURE = 0.42 as const satisfies number;
export const HOT_MIN_TEMPERATURE = 0.58 as const satisfies number;

/**
 * The mild fringe of the cold climate: cold land at or above this
 * temperature (and below COLD_MAX_TEMPERATURE) that is not dry has not yet
 * frozen over — its woods have turned instead, into autumn forest. So the
 * autumn forests wander along the border between the temperate lands and
 * the taiga and tundra, and (with the lapse rate) climb the hillsides of a
 * mild region on the way up to its snow. Dry land there stays tundra; the
 * sea, the shores and the peaks keep their cold variants.
 */
export const AUTUMN_FOREST_MIN_TEMPERATURE = 0.36 as const satisfies number;

/**
 * Spookiness below this is serene: temperate land that is not dry blossoms
 * into cherry groves. At or above DEAD_FOREST_MIN it is spooky: temperate
 * land withers into dead forest, whatever its moisture. In between the
 * ordinary climate biomes apply.
 */
export const CHERRY_GROVE_MAX_SPOOKINESS = 0.42 as const satisfies number;
export const DEAD_FOREST_MIN_SPOOKINESS = 0.58 as const satisfies number;

/**
 * How much colder every height level above sea level is (the lapse rate):
 * high plateaus in a mild climate turn to tundra and the tallest peaks are
 * snow-capped, while the same noise value at sea level stays temperate.
 */
export const TEMPERATURE_LAPSE_PER_LEVEL = 0.02 as const satisfies number;

// Value noise clusters around 0.5; stretching the contrast makes oceans and
// mountain peaks actually appear.
export const NOISE_CONTRAST = 2.4;

// Decorrelate the moisture, temperature and spookiness fields and the
// per-chunk tree / decoration / flower patch / structure / boulder hashes from the
// elevation field (which uses the seed as-is).
export const MOISTURE_SEED_OFFSET = 0x5eed_b10b;
export const TEMPERATURE_SEED_OFFSET = 0x7e4d_c01d;
export const SPOOKINESS_SEED_OFFSET = 0x5b00_c1e5;
export const TREE_SEED_OFFSET = 0x7ee5_eed5;
export const DECORATION_SEED_OFFSET = 0x0dec_0a7e;
export const STRUCTURE_SEED_OFFSET = 0x57ac_7a1e;
export const BOULDER_SEED_OFFSET = 0xb01d_e75e;
export const FLOWER_PATCH_SEED_OFFSET = 0xf10e_7a7c;
/** Salts each tree's own seed into the stream its wild bee hive is rolled from. */
export const BEE_HIVE_SEED_OFFSET = 0xbee5_4a1e;
/** Salts each tree's own seed into the stream its wild bird's nest is rolled from. */
export const BIRD_NEST_SEED_OFFSET = 0xb12d_4e57;

/**
 * How many chunks apart (Chebyshev, so a square) any two structures stand:
 * a chunk that rolls a structure only builds it if it out-ranks every other
 * chunk that rolled one this close. Structures are landmarks, and six of
 * them huddled in one valley is neither a landmark nor a fair fight — this
 * is the floor on the distance between them, whatever the biome's odds.
 */
export const STRUCTURE_MIN_CHUNK_DISTANCE = 8 as const satisfies number;

/** Decorrelates a chunk's structure priority from its structure roll. */
export const STRUCTURE_PRIORITY_SEED_OFFSET = 0x1a7e_5170;
