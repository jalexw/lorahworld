// constants.ts
//
// The tuning of the biome generators: their height range, the noise fields
// (elevation, moisture, temperature, spookiness) at biome_v1's scale —
// biome_v2 reads the same octaves stretched by BIOME_V2_NOISE_SCALE, see
// noise-tuning.ts — and the thresholds that cut those fields into climates.
// Exported so the wiki can quote them.

import type { INoiseOctave } from "../noise";

// Note: generator ids must satisfy the base64url terrain generator id schema,
// which (like base64url proper) rejects lengths of 4n+1 — hence "biome_v1"
// (8 chars), not "biomes_v1" (9).
export const BIOMES_TERRAIN_GENERATOR_ID = "biome_v1" as const;
/**
 * The same biomes at BIOME_V2_NOISE_SCALE times the scale (larger, calmer
 * biome regions) — the default for new worlds. Existing worlds keep the
 * generator stored on their row.
 */
export const BIOMES_V2_TERRAIN_GENERATOR_ID = "biome_v2" as const;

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

// Elevation octaves are measured in chunks (at biome_v1's scale): the large
// octave shapes continents and mountain ranges spanning many chunks, the
// small one adds local ledges and cliffs.
export const ELEVATION_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 12, amplitude: 0.6 },
  { period: 4, amplitude: 0.4 },
];

// Moisture varies slowly so deserts and forests form coherent regions
// rather than a per-chunk checkerboard.
export const MOISTURE_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 14, amplitude: 0.7 },
  { period: 5, amplitude: 0.3 },
];

// Temperature varies slowest of all: climates are continents-wide bands of
// cold, temperate and hot, with just enough fine detail that their edges
// wander rather than run straight.
export const TEMPERATURE_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 18, amplitude: 0.75 },
  { period: 6, amplitude: 0.25 },
];

// Spookiness varies as slowly as temperature: a serene region blossoms
// with cherry groves and a spooky one withers into dead forest, each wide
// enough to wander through.
export const SPOOKINESS_NOISE_OCTAVES: readonly INoiseOctave[] = [
  { period: 16, amplitude: 0.75 },
  { period: 5, amplitude: 0.25 },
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
// per-chunk tree / decoration hashes from the elevation field (which uses
// the seed as-is).
export const MOISTURE_SEED_OFFSET = 0x5eed_b10b;
export const TEMPERATURE_SEED_OFFSET = 0x7e4d_c01d;
export const SPOOKINESS_SEED_OFFSET = 0x5b00_c1e5;
export const TREE_SEED_OFFSET = 0x7ee5_eed5;
export const DECORATION_SEED_OFFSET = 0x0dec_0a7e;
