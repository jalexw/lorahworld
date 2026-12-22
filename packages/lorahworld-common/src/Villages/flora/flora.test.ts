import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { BLOCK_TYPES, getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { prefabIds, type PrefabId } from "@/Prefabs/PrefabType";
import { BIOME_IDS, type BiomeId } from "@/Terrain/ChunkTerrainGenerator/biomes/biome-registry";
import { BIOME_STRUCTURE_CHANCES } from "@/Terrain/ChunkTerrainGenerator/biomes/structure-chances";
import { getTreeKindDefinition, getTreeVariant, treeCells } from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes";
import {
  VILLAGE_TEST_BIOMES,
  VILLAGE_TEST_TIMEOUT_MS,
  villageBiomeTestLayouts,
  villageTestLayouts,
} from "@/tests/village-test-layouts";
import { STREET_GREENERY_PASS_ID } from "../decor/greenery";
import { VILLAGE_OVERHEAD_CLEARANCE } from "../decor";
import { planVillageLayout, rollVillageLayout } from "../village-layout";
import { villagePlanLayout } from "../village-site";
import { VILLAGE_STYLES } from "../village-styles";
import { BIOME_VILLAGE_FLORAS, VILLAGE_FLORAS, plantVillageStyle, villageFloraFor, villageFloraIds } from ".";

setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

const floras = Object.values(VILLAGE_FLORAS);
/** Every block the decor of the villages in some biomes is made of. */
const plantedIn = (...biomes: BiomeId[]): Set<BlockType> =>
  new Set(
    villageBiomeTestLayouts()
      .filter(({ biome }) => biomes.includes(biome))
      .flatMap(({ layout }) => layout.decor.map(({ block_type }) => block_type)),
  );

describe("the village floras", () => {
  test("cover every biome: those that roll villages, and those one's centre may land in", () => {
    for (const biome of BIOME_IDS) {
      expect(villageFloraFor(biome)).toBe(VILLAGE_FLORAS[BIOME_VILLAGE_FLORAS[biome]]);
    }
    const rolling = BIOME_IDS.filter((biome) => (BIOME_STRUCTURE_CHANCES[biome].village ?? 0) > 0);
    expect(rolling.length).toBeGreaterThan(5);
    expect(rolling.every((biome) => villageFloraFor(biome) !== undefined)).toBe(true);
    // Each is some biome's, and all but the green lands' are walked by the tests
    expect(new Set(Object.values(BIOME_VILLAGE_FLORAS))).toEqual(new Set(villageFloraIds));
    expect(new Set([...VILLAGE_TEST_BIOMES.map((biome) => BIOME_VILLAGE_FLORAS[biome]), "temperate"])).toEqual(
      new Set<string>(villageFloraIds),
    );
    for (const id of villageFloraIds) expect(VILLAGE_FLORAS[id].flora_id).toBe(id);
  });

  test("name only blocks there are, and nothing solid among their plants", () => {
    const known: readonly string[] = BLOCK_TYPES;
    for (const { planting, grounds } of floras) {
      const { undergrowth, bushes, tufts, rocks, bed_soil, climber } = grounds;
      for (const list of [undergrowth, bushes, tufts, rocks, ...(planting ? [planting.flowers, planting.crops] : [])]) {
        expect(list.length).toBeGreaterThan(0);
        for (const block_type of list) {
          expect(known).toContain(block_type);
          expect(getBlockTypeDefinition(block_type).solid).toBe(false);
        }
      }
      for (const block_type of [bed_soil, ...(climber ? [climber] : []), ...(planting?.yard_trees ?? []).flatMap(({ log, leaves }) => [log, leaves])]) {
        expect(known).toContain(block_type);
      }
      expect(getBlockTypeDefinition(bed_soil).solid).toBe(true);
    }
  });

  test("grow trees there are, whose crowns on the square and the streets clear a walker's head", () => {
    for (const { planting } of floras) {
      if (!planting) continue;
      const { street_trees, square_trees, trees } = planting;
      for (const list of [street_trees, square_trees, trees]) {
        expect(list.length).toBeGreaterThan(0);
        for (const { kind, variant, height } of list) {
          expect(getTreeVariant(kind, variant).id).toBe(variant);
          if (list === trees) continue;
          for (let trunk_height = height[0]; trunk_height <= height[1]; trunk_height++) {
            for (let seed = 1; seed <= 20; seed++) {
              const cells = treeCells({ kind, variant, trunk_x: 0, trunk_z: 0, base_y: 0, trunk_height, seed: seed * 7919 });
              const lowest = Math.min(...cells.filter(({ part }) => part === "canopy").map(({ dy }) => dy));
              expect(getTreeKindDefinition(kind).canopy_block ? lowest : Infinity).toBeGreaterThanOrEqual(VILLAGE_OVERHEAD_CLEARANCE);
            }
          }
        }
      }
    }
  });

  test("leave a style what it builds of, and swap its hedges for its fence where none grow", () => {
    for (const style of Object.values(VILLAGE_STYLES)) {
      expect(plantVillageStyle(style, VILLAGE_FLORAS.temperate)).toBe(style);
      for (const flora of floras.filter(({ planting }) => planting)) {
        const { palette, weights } = plantVillageStyle(style, flora);
        const { lamp_post, yard_boundary, hedge, streets } = palette;
        expect({ lamp_post, yard_boundary }).toEqual({
          lamp_post: style.palette.lamp_post,
          yard_boundary: style.palette.yard_boundary,
        });
        // Its weights are the style's, but for what the land has its say in
        for (const prefab_id of prefabIds) {
          expect(weights[prefab_id] ?? 1).toBeCloseTo((style.weights[prefab_id] ?? 1) * (flora.builds?.[prefab_id] ?? 1));
        }
        const { worn_ground, footpath, bench, gate_post } = style.palette.streets;
        expect(streets).toMatchObject({ worn_ground, footpath, bench, gate_post });
        if (flora.planting!.hedges === 0) {
          expect([hedge, streets.boundary]).not.toContain("HEDGE");
          expect([palette.yards.front_hedges, palette.yards.back_hedges]).toEqual([0, 0]);
        }
      }
    }
  });
});

describe("a village in a biome", () => {
  test("plants nothing green or blossoming in the desert or the snow", () => {
    const foreign: BlockType[] = ["LEAVES", "BIRCH_LEAVES", "CHERRY_LEAVES", "MAPLE_LEAVES", "HEDGE", "ROSE", "ROSE_TRELLIS", "TALL_GRASS", "GRASS_BLOCK", "BUSH"];
    const desert = plantedIn("desert");
    expect(foreign.filter((block_type) => desert.has(block_type))).toEqual([]);
    expect(desert.has("CACTUS")).toBe(true);
    const tundra = plantedIn("tundra");
    expect(foreign.filter((block_type) => tundra.has(block_type))).toEqual([]);
    const taiga = plantedIn("taiga");
    expect((["CHERRY_LEAVES", "CHERRY_LOG", "LEAVES", "HEDGE", "ROSE", "TULIP"] as const).filter((block_type) => taiga.has(block_type))).toEqual([]);
    expect(taiga.has("PINE_LEAVES")).toBe(true);
  });

  test("builds none of what its land rules out: no orchard in the dunes or the snow", () => {
    const builtIn = (...biomes: BiomeId[]): Set<PrefabId> =>
      new Set(
        villageBiomeTestLayouts()
          .filter(({ biome }) => biomes.includes(biome))
          .flatMap(({ layout }) => [...layout.buildings, ...layout.plots].map(({ prefab_id }) => prefab_id)),
      );
    for (const biome of VILLAGE_TEST_BIOMES) {
      const built = builtIn(biome);
      const ruled_out = Object.entries(villageFloraFor(biome).builds ?? {}).filter(([, times]) => times === 0);
      expect(ruled_out.filter(([prefab_id]) => built.has(prefab_id as PrefabId))).toEqual([]);
    }
    expect((["orchard", "lily_pond", "village_green"] as const).filter((prefab_id) => builtIn("desert", "tundra").has(prefab_id))).toEqual([]);
    // And a land that has no say builds whatever a green one would
    expect(villageFloraFor("cherry_grove").builds).toBeUndefined();
    expect(VILLAGE_FLORAS.temperate.builds).toBeUndefined();
  });

  test("is laid out as it would be anywhere where its land has no say in what is built: only what grows differs", () => {
    const same_buildings = villageBiomeTestLayouts().filter(({ biome }) => !villageFloraFor(biome).builds);
    expect(same_buildings.length).toBeGreaterThan(0);
    for (const { biome, definition, seed, layout } of same_buildings) {
      const { style, flora, decor: _decor, cells: _cells, surfaces, ...plan } = layout;
      const elsewhere = villageTestLayouts().find(
        (tested) => tested.definition === definition && tested.seed === seed && tested.max_extent === undefined,
      )!.layout;
      expect(flora).toBe(villageFloraFor(biome));
      expect(style.style_id).toBe(elsewhere.style.style_id);
      expect({ ...plan }).toEqual({
        ...Object.fromEntries(Object.keys(plan).map((key) => [key, elsewhere[key as keyof typeof elsewhere]])),
      } as typeof plan);
      expect([...surfaces]).toEqual([...elsewhere.surfaces]);
    }
  });

  test("has whole trees: a trunk up from the ground, none of its wood hanging off it but a cactus's arms", () => {
    for (const { layout } of villageBiomeTestLayouts()) {
      const wood = layout.decor.filter(
        ({ pass_id, block_type }) =>
          (pass_id === STREET_GREENERY_PASS_ID || pass_id === "open_ground") && (block_type.endsWith("LOG") || block_type === "CACTUS"),
      );
      const stood = new Set(wood.map(({ x, z, dy }) => `${x},${z},${dy}`));
      for (const { x, z, dy, rest_x, rest_z, block_type } of wood) {
        const on_trunk = x === rest_x && z === rest_z;
        if (!on_trunk) expect(block_type).toBe("CACTUS");
        // On the block beneath it, or an arm's elbow against the trunk
        expect(dy === 0 || stood.has(`${x},${z},${dy - 1}`) || (!on_trunk && stood.has(`${rest_x},${rest_z},${dy}`))).toBe(true);
      }
    }
  });

  test("is the same each time, and with no biome a green land's", () => {
    const { definition, seed, biome, layout, site } = villageBiomeTestLayouts()[0]!;
    const decor = (of: typeof layout) => of.decor;
    expect(decor(planVillageLayout(definition.village, seed, undefined, biome))).toEqual(decor(layout));
    expect(decor(villagePlanLayout(definition, site))).toEqual(decor(layout));
    // The cache keeps a village's biomes apart
    const green = rollVillageLayout(definition.structure_id, definition.village, seed);
    expect(decor(green)).not.toEqual(decor(layout));
    expect(decor(green)).toEqual(decor(planVillageLayout(definition.village, seed, undefined, "plains")));
    expect(green.style).toBe(VILLAGE_STYLES[green.style.style_id]);
  });
});
