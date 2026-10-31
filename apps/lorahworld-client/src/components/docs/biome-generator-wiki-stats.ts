// biome-generator-wiki-stats.ts
//
// The wiki stats of the two biome generators: the climates and biomes and
// everything growing on them, which they share, and the ground each shapes
// — biome_v1's terraces of chunk plateaus, biome_v2's smooth ground with
// water in its hollows. Quoted from the generators' own tuning constants.

import {
  BEACH_MAX_HEIGHT_LEVEL,
  BIOME_IDS,
  BIOME_DEFINITIONS,
  BIOMES_MAX_LAND_HEIGHT_LEVEL,
  BIOMES_OCEAN_HEIGHT_LEVEL,
  CHERRY_GROVE_MAX_SPOOKINESS,
  COLD_MAX_TEMPERATURE,
  AUTUMN_FOREST_MIN_TEMPERATURE,
  DEAD_FOREST_MIN_SPOOKINESS,
  DESERT_MAX_MOISTURE,
  FOREST_MIN_MOISTURE,
  HOT_MIN_TEMPERATURE,
  listBiomeDefinitions,
  TEMPERATURE_LAPSE_PER_LEVEL,
  TREE_KIND_DEFINITIONS,
  TREE_KINDS,
  listTreeVariants,
  treeKindTrunkHeightRange,
  BOULDER_KINDS,
  BOULDER_KIND_DEFINITIONS,
  listBiomesWithBoulderKind,
  listBiomesGrowingFlower,
  FLOWER_PATCH_RADIUS,
  ELEVATION_NOISE_OCTAVES,
  MOISTURE_NOISE_OCTAVES,
  SPOOKINESS_NOISE_OCTAVES,
  TEMPERATURE_NOISE_OCTAVES,
  MOUNTAINS_MIN_HEIGHT_LEVEL,
  SEA_LEVEL,
  OCEAN_FLOOR_SLOPE,
  OCEAN_FLOOR_CURVE,
  GROUND_DETAIL_OCTAVES,
  HILL_OCTAVES,
  HILL_VALLEY_DEPTH,
  HILLINESS_MIN,
  MOUNTAIN_RIDGE_HEIGHT,
  MOUNTAIN_RIDGE_PERIOD,
  SPAWN_PLAZA_BLEND,
  FIXED_STRUCTURE_MAX_RISE,
  BIOME_BLEND_JITTER,
  BIOME_BLEND_WARP_OCTAVES,
  ICE_FLOE_JITTER,
  ICE_FLOE_WARP_OCTAVES,
  type INoiseOctave,
} from "@lorahworld/common/ChunkTerrainGenerator";
import { FLOWER_BLOCK_TYPES, getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import {
  BREATH_MAX_SECONDS,
  DROWNING_HIT_FRACTION,
} from "@lorahworld/common/physics/water/breath";
import type { WikiStat } from "./wiki-stat-list";

/** The furthest (whole blocks) a biome border's blend reaches: its warp's octaves and jitter at their widest. */
function blendReach(octaves: readonly INoiseOctave[], jitter: number): number {
  return Math.round(octaves.reduce((sum, octave) => sum + octave.amplitude, 0) + jitter);
}

/** "36 / 12 chunks": the periods of a noise field's octaves, largest first. */
function noisePeriods(octaves: readonly INoiseOctave[]): string {
  return `${octaves.map((octave) => octave.period).join(" / ")} chunks`;
}

/** The climates and the biomes they make, shared by both biome generators. */
export function biomeClimateWikiStats(): WikiStat[] {
  return [
    {
      label: "Biomes",
      value: String(BIOME_IDS.length),
      hint: listBiomeDefinitions()
        .map((biome) => biome.display_name)
        .join(", "),
    },
    {
      label: "Noise periods",
      value: `Elevation ${noisePeriods(ELEVATION_NOISE_OCTAVES)}`,
      hint:
        "Largest octave first; the wider the periods, the larger every ocean, mountain range and biome region — " +
        `moisture ${noisePeriods(MOISTURE_NOISE_OCTAVES)}, ` +
        `temperature ${noisePeriods(TEMPERATURE_NOISE_OCTAVES)}, ` +
        `spookiness ${noisePeriods(SPOOKINESS_NOISE_OCTAVES)}`,
    },
    {
      label: "Climates",
      value: "Cold, temperate, hot",
      hint:
        `A seeded temperature field: below ${COLD_MAX_TEMPERATURE} is cold (snow, ice, tundra, taiga), ` +
        `${HOT_MIN_TEMPERATURE} and above is hot (desert, savanna, jungle), between is temperate (plains, forest, desert)`,
    },
    {
      label: "Autumn forests from",
      value: String(AUTUMN_FOREST_MIN_TEMPERATURE),
      hint:
        `The mild fringe of the cold climate: land between ${AUTUMN_FOREST_MIN_TEMPERATURE} and ${COLD_MAX_TEMPERATURE} ` +
        "that is not dry has turned rather than frozen — autumn forest of maples and aspens, pumpkins and wild turkeys",
    },
    {
      label: "Moisture",
      value: "Dry, moderate, wet",
      hint:
        `A second field: below ${DESERT_MAX_MOISTURE} is dry (desert or tundra), ` +
        `${FOREST_MIN_MOISTURE} and above is wet (forest, jungle or taiga), between is plains, savanna or tundra`,
    },
    {
      label: "Spookiness",
      value: "Serene, ordinary, spooky",
      hint:
        `A fourth field over temperate land: below ${CHERRY_GROVE_MAX_SPOOKINESS} is serene (cherry groves, unless dry), ` +
        `${DEAD_FOREST_MIN_SPOOKINESS} and above is spooky (dead forest), between is the ordinary plains, forest and desert`,
    },
    {
      label: "Cooling per level",
      value: String(TEMPERATURE_LAPSE_PER_LEVEL),
      hint: "Temperature lost for every height level above sea level, so high plateaus turn to tundra and peaks to snow",
    },
  ];
}

/** biome_v1's ground: chunk plateaus joined by ramps and layered cliffs. */
export function terracedBiomeGroundWikiStats(): WikiStat[] {
  return [
    {
      label: "Height levels",
      value: `${BIOMES_OCEAN_HEIGHT_LEVEL} to ${BIOMES_MAX_LAND_HEIGHT_LEVEL}`,
      hint: "Chunk plateaus joined by ramps; cliffs are layered, a band of topsoil over stone",
    },
    {
      label: "Mountains from level",
      value: String(MOUNTAINS_MIN_HEIGHT_LEVEL),
      hint: "Land this high up is bare stone — or snow-capped in a cold climate",
    },
    {
      label: "Shores up to level",
      value: String(BEACH_MAX_HEIGHT_LEVEL),
      hint: "Low land bordering the ocean turns to a sandy beach, or a gravel shore in the cold",
    },
  ];
}

/** The deepest the sea bed lies below the shore line (the elevation field at its lowest, two levels down). */
const OCEAN_FLOOR_DEPTH: number = 2 * OCEAN_FLOOR_SLOPE + 4 * OCEAN_FLOOR_CURVE;

/** biome_v2's ground: smooth, rolling, ridged, with water in its hollows. */
export function smoothBiomeGroundWikiStats(): WikiStat[] {
  return [
    {
      label: "Ground",
      value: "Smooth heightfield",
      hint: "A height at every block corner, blended smoothly in between and continuing seamlessly from chunk to chunk — rolling hills and valleys rather than plateaus and cliffs",
    },
    {
      label: "Hills",
      value: `Up to ${HILL_OCTAVES.reduce((sum, octave) => sum + octave.amplitude, 0).toFixed(1)} blocks high`,
      hint:
        `Hills about ${HILL_OCTAVES.map((octave) => octave.period).join(" / ")} blocks across rise over the land, their valleys dipping ` +
        `${Math.round(HILL_VALLEY_DEPTH * 100)}% as deep; a slow hilliness field turns whole regions from gentle lowland ` +
        `(${Math.round(HILLINESS_MIN * 100)}% of the hills' height) to hill country, and the coasts stay gentle. ` +
        `Finer rolling detail (${GROUND_DETAIL_OCTAVES.map((octave) => octave.period).join(" / ")} blocks) covers everything`,
    },
    {
      label: "Mountain crags",
      value: `Up to ${MOUNTAIN_RIDGE_HEIGHT} blocks`,
      hint: `Over the mountains (from level ${MOUNTAINS_MIN_HEIGHT_LEVEL} up) the hills rise taller, and branching crags about ${MOUNTAIN_RIDGE_PERIOD} blocks apart run over them`,
    },
    {
      label: "Sea level",
      value: String(SEA_LEVEL),
      hint: "Water fills every hollow below this height — the seas, and lakes inland — frozen into walkable ice in the cold",
    },
    {
      label: "Deepest water",
      value: `About ${Math.round(OCEAN_FLOOR_DEPTH + SEA_LEVEL)} blocks`,
      hint:
        "The sea bed shelves gently along the shore — shallows to wade through — then falls away into deep water: " +
        `whoever stays under longer than ${BREATH_MAX_SECONDS} seconds starts drowning, ` +
        `losing ${Math.round(DROWNING_HIT_FRACTION * 100)}% of their health every second`,
    },
    {
      label: "Biome borders",
      value: `Mixed over up to ${blendReach(BIOME_BLEND_WARP_OCTAVES, BIOME_BLEND_JITTER)} blocks`,
      hint:
        "Neighbouring biomes interleave along their borders — tongues, islands and speckles of each other's ground — " +
        `rather than meeting in a straight line; where a frozen sea meets open water its ice breaks up into floes and leads over up to ${blendReach(ICE_FLOE_WARP_OCTAVES, ICE_FLOE_JITTER)} blocks`,
    },
    {
      label: "Plaza blend",
      value: `${SPAWN_PLAZA_BLEND} blocks`,
      hint: "How far the level spawn plaza slopes back into the land around it",
    },
    {
      label: "Levelled clearings",
      value: `Up to ${FIXED_STRUCTURE_MAX_RISE} blocks of fall`,
      hint: "Goblin camps and wizard totems stand on dry ground no steeper than this across its chunk, levelled flat under their clearing",
    },
  ];
}

/** The trees, boulders and flowers, shared by both biome generators. */
export function biomeGrowthWikiStats(): WikiStat[] {
  return [
    {
      label: "Tree kinds",
      value: String(TREE_KINDS.length),
      hint: TREE_KINDS.map(
        (kind) =>
          `${TREE_KIND_DEFINITIONS[kind].display_name} (${treeKindTrunkHeightRange(kind).join("-")} tall)`,
      ).join(", "),
    },
    {
      label: "Tree shapes",
      value: String(listTreeVariants().length),
      hint:
        "Each tree rolls one of its kind's shapes, and the procedural ones (every shape but the classics) roll their crowns, stems and roots from the tree's own seed — " +
        listTreeVariants()
          .map(({ variant }) => variant.display_name)
          .join(", "),
    },
    {
      label: "Boulders",
      value: String(BOULDER_KINDS.length),
      hint: BOULDER_KINDS.map(
        (kind) =>
          `${BOULDER_KIND_DEFINITIONS[kind].display_name} (${listBiomesWithBoulderKind(kind)
            .map((biome) => BIOME_DEFINITIONS[biome].display_name)
            .join(", ")})`,
      ).join("; "),
    },
    {
      label: "Flowers",
      value: String(FLOWER_BLOCK_TYPES.length),
      hint:
        `Grown in patches of one kind, clumped within ${FLOWER_PATCH_RADIUS} blocks of the patch's heart — ` +
        FLOWER_BLOCK_TYPES.filter((flower) => listBiomesGrowingFlower(flower).length > 0)
          .map(
            (flower) =>
              `${getBlockTypeDefinition(flower).display_name} (${listBiomesGrowingFlower(flower)
                .map((biome) => BIOME_DEFINITIONS[biome].display_name)
                .join(", ")})`,
          )
          .join("; "),
    },
  ];
}
