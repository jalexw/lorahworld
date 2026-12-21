import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { getTreeVariant, treeCells } from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes";
import { VILLAGE_TEST_TIMEOUT_MS, villageTestLayouts } from "@/tests/village-test-layouts";
import { villageBuildingRect } from "../../village-building";
import { cellDistanceToRect } from "../../village-queries";
import { VILLAGE_STYLES } from "../../village-styles";
import { VILLAGE_OVERHEAD_CLEARANCE, type IVillageLaidDecorBlock } from "..";
import { OPEN_GROUND_PASS_ID, STREET_GREENERY_PASS_ID } from ".";

const isWood = ({ block_type }: IVillageLaidDecorBlock): boolean => block_type.endsWith("LOG");
const isLeaf = ({ block_type }: IVillageLaidDecorBlock): boolean => block_type.endsWith("LEAVES");

/** The trees of a village: their blocks, by the trunk's cell they rest on. */
function treesOf(decor: readonly IVillageLaidDecorBlock[]): Map<string, IVillageLaidDecorBlock[]> {
  const trees = new Map<string, IVillageLaidDecorBlock[]>();
  for (const block of decor) {
    if ((block.pass_id === OPEN_GROUND_PASS_ID || block.pass_id === STREET_GREENERY_PASS_ID) && (isWood(block) || isLeaf(block))) {
      const key = `${block.rest_x},${block.rest_z}`;
      trees.set(key, [...(trees.get(key) ?? []), block]);
    }
  }
  return trees;
}

// Every test here walks a hundred and twenty villages and towns
setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

describe("a village's trees", () => {
  test("are whole: a trunk up from the ground, its crown resting on the same cell", () => {
    for (const { layout } of villageTestLayouts()) {
      const trees = treesOf(layout.decor);
      expect(trees.size).toBeGreaterThan(2);
      for (const [cell, blocks] of trees) {
        const trunk = blocks.filter((block) => isWood(block) && `${block.x},${block.z}` === cell).map(({ dy }) => dy);
        expect(trunk.sort((a, b) => a - b)).toEqual(trunk.map((_, dy) => dy));
        expect(trunk.length).toBeGreaterThanOrEqual(3);
        expect(blocks.filter(isLeaf).length).toBeGreaterThanOrEqual(8);
        // No root or stem off its trunk's cell, to float where the ground falls away
        expect(blocks.filter(isWood)).toHaveLength(trunk.length);
      }
    }
  });

  test("stand clear of every wall and roof", () => {
    for (const { layout } of villageTestLayouts()) {
      const houses = [...layout.buildings, ...layout.plots].map(villageBuildingRect);
      for (const { x, z } of [...treesOf(layout.decor).values()].flat()) {
        expect(houses.every((rect) => cellDistanceToRect(rect, x, z) > 1)).toBe(true);
      }
    }
  });

  test("grow thicker towards the edge, with most of the open ground left open", () => {
    let near = 0;
    let far = 0;
    for (const { layout } of villageTestLayouts()) {
      for (const cell of treesOf(layout.decor).keys()) {
        const [x, z] = cell.split(",").map(Number) as [number, number];
        if (Math.hypot(x, z) < layout.extent / 2) near++;
        else far++;
      }
      const { min_x, max_x, min_z, max_z } = layout.bounds;
      let unbuilt = 0;
      for (let x = min_x; x <= max_x; x++) {
        for (let z = min_z; z <= max_z; z++) {
          if (layout.cells.usageAt(x, z) === "unbuilt") unbuilt++;
        }
      }
      // What the greenery itself stands on (the yards' fences and beds are the yard passes' own)
      const taken = new Set(
        layout.decor
          .filter(({ pass_id, dy }) => dy === 0 && (pass_id === OPEN_GROUND_PASS_ID || pass_id === STREET_GREENERY_PASS_ID))
          .map(({ x, z }) => `${x},${z}`),
      ).size;
      expect(taken).toBeLessThan(unbuilt / 3);
    }
    expect(far).toBeGreaterThan(near * 2);
  });

  test("hold their crowns over a walker's head along the streets and on the square", () => {
    for (const { layout } of villageTestLayouts()) {
      for (const block of layout.decor) {
        if (block.pass_id === STREET_GREENERY_PASS_ID && isLeaf(block)) {
          expect(block.dy).toBeGreaterThanOrEqual(VILLAGE_OVERHEAD_CLEARANCE);
        }
      }
    }
  });

  test("are kinds and variants the wild grows, in every style", () => {
    for (const { palette: { streets } } of Object.values(VILLAGE_STYLES)) {
      for (const { kind, variant, height } of [...streets.trees, ...streets.street_trees, ...streets.square_trees]) {
        expect(getTreeVariant(kind, variant).id).toBe(variant);
        for (const trunk_height of height) {
          const cells = treeCells({ kind, variant, trunk_x: 0, trunk_z: 0, base_y: 0, trunk_height, seed: 1 });
          expect(cells.some(({ part }) => part === "canopy")).toBe(true);
        }
      }
    }
  });
});

describe("what lies on a village's open ground", () => {
  test("is only what a yard or a field has, every orientable block turned some way", () => {
    for (const { layout } of villageTestLayouts()) {
      for (const block of layout.decor) {
        const { orientable } = getBlockTypeDefinition(block.block_type);
        expect(block.facing !== undefined).toBe(orientable === true);
      }
    }
  });
});
