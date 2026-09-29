// biome-registry.ts
//
// The biomes as data: what each one's surface and topsoil are made of,
// whether it is water, and which tree kinds it rolls and how often. The
// climate table in climate.ts picks a biome; everything downstream
// (surfaces, cliff layers, trees, the wiki) reads it from here.

import type { TerrainType } from "@/Terrain";
import type { TreeKind } from "./tree-shapes";

export const BIOME_IDS = [
  "ocean",
  "frozen_ocean",
  "beach",
  "stony_shore",
  "desert",
  "plains",
  "forest",
  "cherry_grove",
  "dead_forest",
  "savanna",
  "jungle",
  "tundra",
  "taiga",
  "autumn_forest",
  "mountains",
  "snowy_mountains",
] as const satisfies readonly string[];

export type BiomeId = (typeof BIOME_IDS)[number];

/** One kind of tree a biome grows, and how often relative to its others. */
export interface IBiomeTreeKindWeight {
  readonly kind: TreeKind;
  readonly weight: number;
}

/**
 * A biome whose woods are all one kind of tree (each tree still rolls one
 * of the kind's variants).
 */
function only(kind: TreeKind): readonly IBiomeTreeKindWeight[] {
  return [{ kind, weight: 1 }];
}

/** How a biome rolls its trees per chunk (see `trees.ts`). */
export interface IBiomeTreeRoll {
  /** The kinds each tree is rolled from, by weight. */
  readonly kinds: readonly IBiomeTreeKindWeight[];
  /** Probability in (0, 1] that a chunk grows any trees at all. */
  readonly chance: number;
  /** Inclusive count range for a chunk that does. */
  readonly count: readonly [min: number, max: number];
}

export interface IBiomeDefinition {
  readonly biome: BiomeId;
  readonly display_name: string;
  readonly description: string;
  /** The walkable surface material. */
  readonly surface: TerrainType;
  /**
   * The material of the topsoil band a cliff face exposes directly beneath
   * the surface — the "dirt" the stone sits beneath.
   */
  readonly topsoil: TerrainType;
  /** Water biomes stay flat and grow nothing. */
  readonly is_water: boolean;
  readonly trees: IBiomeTreeRoll | null;
}

export const BIOME_DEFINITIONS: Record<BiomeId, IBiomeDefinition> = {
  ocean: {
    biome: "ocean",
    display_name: "Ocean",
    description: "Flat water below sea level.",
    surface: "OCEAN",
    topsoil: "DIRT",
    is_water: true,
    trees: null,
  },
  frozen_ocean: {
    biome: "frozen_ocean",
    display_name: "Frozen Ocean",
    description: "The sea of a cold climate, frozen over into blue ice.",
    surface: "ICE",
    topsoil: "DIRT",
    is_water: true,
    trees: null,
  },
  beach: {
    biome: "beach",
    display_name: "Beach",
    description: "Low sandy land bordering the ocean.",
    surface: "SAND",
    topsoil: "SAND",
    is_water: false,
    trees: null,
  },
  stony_shore: {
    biome: "stony_shore",
    display_name: "Stony Shore",
    description: "A cold, gravelly shore bordering a frozen sea.",
    surface: "GRAVEL",
    topsoil: "GRAVEL",
    is_water: false,
    trees: null,
  },
  desert: {
    biome: "desert",
    display_name: "Desert",
    description: "Dry sand dunes studded with cactus columns, saguaros and dead bushes.",
    surface: "SAND",
    topsoil: "SAND",
    is_water: false,
    trees: { kinds: only("cactus"), chance: 0.6, count: [1, 2] },
  },
  plains: {
    biome: "plains",
    display_name: "Plains",
    description: "Temperate grass meadows with the occasional lone oak or birch.",
    surface: "GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: {
      kinds: [
        { kind: "oak", weight: 3 },
        { kind: "birch", weight: 1 },
      ],
      chance: 0.2,
      count: [1, 1],
    },
  },
  forest: {
    biome: "forest",
    display_name: "Forest",
    description: "Wet temperate land covered in oaks and birches, great and small.",
    surface: "GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: {
      kinds: [
        { kind: "oak", weight: 3 },
        { kind: "birch", weight: 2 },
      ],
      chance: 1,
      count: [1, 2],
    },
  },
  cherry_grove: {
    biome: "cherry_grove",
    display_name: "Cherry Grove",
    description:
      "Serene temperate meadows blooming with cherry trees.",
    surface: "GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: { kinds: only("cherry"), chance: 1, count: [1, 2] },
  },
  dead_forest: {
    biome: "dead_forest",
    display_name: "Dead Forest",
    description:
      "Spooky temperate land of bare earth, dead bushes and toadstools under leafless grey trunks and gnarled snags.",
    surface: "DIRT",
    topsoil: "DIRT",
    is_water: false,
    trees: { kinds: only("dead"), chance: 1, count: [2, 4] },
  },
  savanna: {
    biome: "savanna",
    display_name: "Savanna",
    description: "Hot, sun-scorched grassland dotted with flat-topped and leaning acacias.",
    surface: "DRY_GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: { kinds: only("acacia"), chance: 0.6, count: [1, 1] },
  },
  jungle: {
    biome: "jungle",
    display_name: "Jungle",
    description: "Hot, wet land under a dense canopy of towering trees and buttressed jungle giants.",
    surface: "GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: { kinds: only("jungle"), chance: 1, count: [2, 3] },
  },
  tundra: {
    biome: "tundra",
    display_name: "Tundra",
    description: "Cold, treeless snowfields of stones and dead bushes.",
    surface: "SNOW",
    topsoil: "DIRT",
    is_water: false,
    trees: null,
  },
  taiga: {
    biome: "taiga",
    display_name: "Taiga",
    description: "Cold, wet snowfields under a forest of pines and tall spruces, with the odd birch.",
    surface: "SNOW",
    topsoil: "DIRT",
    is_water: false,
    trees: {
      kinds: [
        { kind: "pine", weight: 4 },
        { kind: "birch", weight: 1 },
      ],
      chance: 1,
      count: [1, 3],
    },
  },
  autumn_forest: {
    biome: "autumn_forest",
    display_name: "Autumn Forest",
    description:
      "The mild fringe of the cold lands, where the woods have turned rather than frozen: scarlet maples and golden aspens, with the odd dark pine, over grass strewn with fallen leaves — pumpkins ripening on the forest floor and wild turkeys foraging beneath the trees.",
    surface: "AUTUMN_GRASS",
    topsoil: "DIRT",
    is_water: false,
    trees: {
      kinds: [
        { kind: "maple", weight: 3 },
        { kind: "aspen", weight: 2 },
        { kind: "pine", weight: 1 },
      ],
      chance: 1,
      count: [1, 2],
    },
  },
  mountains: {
    biome: "mountains",
    display_name: "Mountains",
    description: "High land of bare stone.",
    surface: "STONE",
    topsoil: "STONE",
    is_water: false,
    trees: null,
  },
  snowy_mountains: {
    biome: "snowy_mountains",
    display_name: "Snowy Mountains",
    description: "Snow-capped peaks, the stone beneath showing on every cliff.",
    surface: "SNOW",
    topsoil: "STONE",
    is_water: false,
    trees: null,
  },
};

export function getBiomeDefinition(biome: BiomeId): IBiomeDefinition {
  return BIOME_DEFINITIONS[biome];
}

export function listBiomeDefinitions(): IBiomeDefinition[] {
  return BIOME_IDS.map((biome) => BIOME_DEFINITIONS[biome]);
}

/** The walkable surface material of a biome. */
export function biomeSurfaceTerrainType(biome: BiomeId): TerrainType {
  return BIOME_DEFINITIONS[biome].surface;
}

/** The material of the topsoil band a cliff face exposes beneath a biome's surface. */
export function biomeTopsoilTerrainType(biome: BiomeId): TerrainType {
  return BIOME_DEFINITIONS[biome].topsoil;
}
