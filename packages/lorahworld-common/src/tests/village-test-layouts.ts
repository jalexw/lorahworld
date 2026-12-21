// village-test-layouts.ts
//
// The villages the layout and decor tests walk: every kind, over many
// seeds, and the town held to its plaza — each laid out once, and built
// once (on level ground at the origin) for the tests that read its blocks.
// Laying out a hundred and twenty of them takes seconds: a test file that
// walks them gives its tests `VILLAGE_TEST_TIMEOUT_MS`. None of them stands
// in a biome; a few more do, one biome to each flora.

import type { WorldBlockDefinition } from "@/Blocks/Block";
import { TOWN, VILLAGE } from "@/Structures";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import type { BiomeId } from "@/Terrain/ChunkTerrainGenerator/biomes/biome-registry";
import { planVillageLayout, villageBlocks, type IVillageLayout } from "@/Villages";

/** Time enough for a test that walks every test village, on a busy machine. */
export const VILLAGE_TEST_TIMEOUT_MS = 60_000 as const satisfies number;

export const VILLAGE_TEST_SEEDS: readonly number[] = Array.from({ length: 40 }, (_, i) => (i + 1) * 104_729);

export const VILLAGE_TEST_KINDS: readonly IVillageStructureDefinition[] = [VILLAGE, TOWN].map((definition) => {
  if (definition.layout !== "village") throw new Error("not a village");
  return definition;
});

/** What the terraced generator can give the town: its spawn plaza. */
export const TOWN_PLAZA_EXTENT = 38 as const satisfies number;

export interface IVillageTestLayout {
  readonly definition: IVillageStructureDefinition;
  readonly seed: number;
  readonly max_extent?: number;
  readonly layout: IVillageLayout;
  /** The village on level ground at the origin. */
  readonly site: IVillageSite;
}

let layouts: IVillageTestLayout[] | null = null;

/** Every kind of village over every seed, and the town again held to its plaza. */
export function villageTestLayouts(): readonly IVillageTestLayout[] {
  layouts ??= [...VILLAGE_TEST_KINDS.map((definition) => ({ definition, max_extent: undefined })), {
    definition: VILLAGE_TEST_KINDS[1]!,
    max_extent: TOWN_PLAZA_EXTENT,
  }].flatMap(({ definition, max_extent }) =>
    VILLAGE_TEST_SEEDS.map((seed) => ({
      definition,
      seed,
      max_extent,
      layout: planVillageLayout(definition.village, seed, max_extent),
      site: { seed, centre_x: 0, centre_z: 0, floor_y: 0, max_extent },
    })),
  );
  return layouts;
}

/** A biome for every village flora but the green lands', which the layouts above have. */
export const VILLAGE_TEST_BIOMES = [
  "beach", "desert", "cherry_grove", "dead_forest", "savanna", "jungle", "tundra", "taiga", "autumn_forest", "mountains",
] as const satisfies readonly BiomeId[];
/** Two villages and a town in each. */
const BIOME_LAYOUTS = [[0, 0], [0, 2], [1, 1]] as const satisfies readonly (readonly [kind: number, seed: number])[];

export interface IVillageBiomeTestLayout extends IVillageTestLayout {
  readonly biome: BiomeId;
}

let biome_layouts: IVillageBiomeTestLayout[] | null = null;

/** A few villages in each of `VILLAGE_TEST_BIOMES`. */
export function villageBiomeTestLayouts(): readonly IVillageBiomeTestLayout[] {
  biome_layouts ??= VILLAGE_TEST_BIOMES.flatMap((biome) =>
    BIOME_LAYOUTS.map(([kind, index]) => {
      const definition = VILLAGE_TEST_KINDS[kind]!;
      const seed = VILLAGE_TEST_SEEDS[index]!;
      return {
        biome,
        definition,
        seed,
        layout: planVillageLayout(definition.village, seed, undefined, biome),
        site: { seed, centre_x: 0, centre_z: 0, floor_y: 0, biome },
      };
    }),
  );
  return biome_layouts;
}

const blocks = new WeakMap<IVillageTestLayout, readonly WorldBlockDefinition[]>();

/** Every block of a test village, standing at its `site` (built once). */
export function villageTestBlocks(tested: IVillageTestLayout): readonly WorldBlockDefinition[] {
  let built = blocks.get(tested);
  if (!built) {
    built = villageBlocks(tested.definition, tested.site);
    blocks.set(tested, built);
  }
  return built;
}
