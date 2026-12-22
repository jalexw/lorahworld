import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { blockFacingStep } from "@/Blocks/block-facing";
import type { TerrainType } from "@/Terrain";
import { VILLAGE_TEST_TIMEOUT_MS, villageTestLayouts, type IVillageTestLayout } from "@/tests/village-test-layouts";
import { villageBuildingRect, villageFrontDirection } from "../../village-building";
import { villageCellKey, villageCellOfKey, villagePlanCells } from "../../village-cells";
import { cellDistanceToRect, villageLotRect } from "../../village-queries";
import { rectContainsCell, type IVillageRect } from "../../village-rect";
import { villageStreetRun } from "../../village-streets";
import { VILLAGE_DECOR_PASSES, decorateVillage, type IVillageLaidDecorBlock } from "..";
import { OPEN_GROUND_PASS_ID, STREET_GREENERY_PASS_ID } from "../greenery";
import { PAVING_PASS_ID, SQUARE_FURNITURE_PASS_ID, VILLAGE_GATES_PASS_ID } from ".";

const laidBy = ({ layout }: IVillageTestLayout, pass_id: string): IVillageLaidDecorBlock[] =>
  layout.decor.filter((block) => block.pass_id === pass_id);
const cellsOf = (rect: IVillageRect): [number, number][] => {
  const cells: [number, number][] = [];
  for (let z = rect.min_z; z <= rect.max_z; z++) {
    for (let x = rect.min_x; x <= rect.max_x; x++) cells.push([x, z]);
  }
  return cells;
};
/** The share of some cells made of each surface. */
const shares = (tested: IVillageTestLayout, cells: readonly (readonly [number, number])[]) => {
  const count = new Map<TerrainType, number>();
  for (const [x, z] of cells) {
    const surface = tested.layout.surfaces.get(villageCellKey(x, z))!;
    count.set(surface, (count.get(surface) ?? 0) + 1);
  }
  return (terrain_type: TerrainType): number => (count.get(terrain_type) ?? 0) / cells.length;
};

// Every test here walks a hundred and twenty villages and towns
setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

describe("a village's paving", () => {
  test("cobbles a town's square and its roads near it, and lets them run out into dirt", () => {
    // Its patches are puddles a few cells wide: a town's few cells of road by the square may be mostly one
    const by_the_square: number[] = [];
    const at_the_edge: number[] = [];
    for (const tested of villageTestLayouts().filter(({ definition }) => definition.structure_id === "town")) {
      const { layout } = tested;
      const cells = villagePlanCells(tested.definition.village, layout);
      const open = cellsOf(layout.square).filter(([x, z]) => cells.usageAt(x, z) === "square");
      expect(shares(tested, open)("COBBLESTONE")).toBeGreaterThan(0.45);
      const road = layout.roads.filter(({ kind }) => kind === "main").flatMap(({ rect }) => cellsOf(rect));
      const out = ([x, z]: readonly [number, number]): number => Math.max(Math.abs(x), Math.abs(z)) / layout.extent;
      by_the_square.push(shares(tested, road.filter((cell) => out(cell) < 0.4))("COBBLESTONE"));
      const ends = road.filter((cell) => out(cell) > 0.85);
      if (ends.length > 0) {
        expect(shares(tested, ends)("COBBLESTONE")).toBe(0);
        at_the_edge.push(shares(tested, ends)("DIRT"));
      }
    }
    const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean(by_the_square)).toBeGreaterThan(0.6);
    expect(mean(at_the_edge)).toBeGreaterThan(0.5);
  });

  test("keeps a village's streets dirt and gravel, its square gravel worn to its style's ground", () => {
    for (const tested of villageTestLayouts().filter(({ definition }) => definition.structure_id === "village")) {
      const { layout } = tested;
      const roads = shares(tested, layout.roads.flatMap(({ rect }) => cellsOf(rect)));
      expect(roads("DIRT")).toBeGreaterThan(0.45);
      expect(roads("DIRT") + roads("GRAVEL")).toBeCloseTo(1);
      const square = shares(tested, cellsOf(layout.square));
      expect(square("GRAVEL")).toBeGreaterThan(0.6);
      // ...and trodden to dirt about its villagers
      const { worn_ground } = layout.style.palette.streets;
      expect(square("GRAVEL") + square("DIRT") + (worn_ground === "DIRT" ? 0 : square(worn_ground))).toBeCloseTo(1);
      const { footpath } = layout.style.palette.streets;
      for (const [x, z] of [...layout.buildings, ...layout.plots].flatMap(({ path }) => path)) {
        expect(layout.surfaces.get(villageCellKey(x, z))).toBe(footpath);
      }
    }
  });

  test("wears the ground beside every street, and of a lot's ground only the cell at the street's edge", () => {
    for (const { definition, layout } of villageTestLayouts()) {
      const plan_cells = villagePlanCells(definition.village, layout);
      const lots = [...layout.buildings, ...layout.plots].map(villageLotRect);
      const streets = [layout.square, ...layout.roads.map(({ rect }) => rect)];
      let worn = 0;
      for (const key of layout.surfaces.keys()) {
        const [x, z] = villageCellOfKey(key);
        if (!["unbuilt", "pad"].includes(plan_cells.usageAt(x, z))) continue;
        worn++;
        const distance = Math.min(...streets.map((rect) => cellDistanceToRect(rect, x, z)));
        expect(distance).toBeLessThanOrEqual(lots.some((lot) => rectContainsCell(lot, x, z)) ? 1 : 2);
      }
      expect(worn).toBeGreaterThan(5);
    }
  });
});

describe("the square's furniture", () => {
  test("leaves the ways across the square open, and customers room before a stall's counter", () => {
    for (const tested of villageTestLayouts()) {
      const { road_half_width } = tested.definition.village;
      const blocks = laidBy(tested, SQUARE_FURNITURE_PASS_ID);
      expect(blocks.length).toBeGreaterThan(0);
      for (const { x, z } of blocks) {
        const side = Math.abs(z) > Math.abs(x) ? (z < 0 ? "north" : "south") : x < 0 ? "west" : "east";
        if (tested.layout.roads.some(({ kind, direction }) => kind === "main" && direction === side)) {
          expect(Math.min(Math.abs(x), Math.abs(z))).toBeGreaterThan(road_half_width);
        }
        for (const stall of tested.layout.stalls) {
          const rect = villageBuildingRect(stall);
          const [dx, dz] = villageFrontDirection(stall.rotation);
          const before = { min_x: rect.min_x + dx, max_x: rect.max_x + dx, min_z: rect.min_z + dz, max_z: rect.max_z + dz };
          expect(rectContainsCell(before, x, z)).toBe(false);
        }
      }
    }
  });

  test("sets benches two wide, looking on to open ground", () => {
    for (const tested of villageTestLayouts()) {
      const { bench } = tested.layout.style.palette.streets;
      const benches = laidBy(tested, SQUARE_FURNITURE_PASS_ID).filter(({ block_type }) => block_type === bench);
      const seats = new Set(benches.map(({ x, z }) => `${x},${z}`));
      for (const { x, z, facing } of benches) {
        const [dx, dz] = blockFacingStep(facing!);
        expect(tested.layout.cells.usageAt(x + dx, z + dz)).not.toBe("building");
        expect(seats.has(`${x + dz},${z + dx}`) || seats.has(`${x - dz},${z - dx}`)).toBe(true);
      }
    }
  });
});

describe("a village's gates", () => {
  test("stand beside the ends of its main roads, lit, never in one, most ends having them", () => {
    let ends = 0;
    let gated = 0;
    for (const tested of villageTestLayouts()) {
      const { layout } = tested;
      const lanterns = laidBy(tested, VILLAGE_GATES_PASS_ID).filter(({ block_type }) => block_type === "LANTERN");
      for (const road of layout.roads.filter(({ kind }) => kind === "main")) {
        const { axis, end, low, high } = villageStreetRun(road);
        const posts = lanterns.filter(({ x, z }) => {
          const [along, across] = axis === "x" ? [x, z] : [z, x];
          return Math.abs(along - end) <= 7 && (across === low - 1 || across === high + 1);
        });
        ends++;
        gated += posts.length > 0 ? 1 : 0;
      }
    }
    expect(gated / ends).toBeGreaterThan(0.75);
  });
});

describe("the passes over a village's public ground", () => {
  test("stand nothing on a street, a trail, a footpath or a lot", () => {
    const passes = [PAVING_PASS_ID, SQUARE_FURNITURE_PASS_ID, VILLAGE_GATES_PASS_ID, "street_greenery", "open_ground"];
    for (const { definition, layout } of villageTestLayouts()) {
      const cells = villagePlanCells(definition.village, layout);
      const lots = [...layout.buildings, ...layout.plots].map(villageLotRect);
      for (const { pass_id, x, z, dy } of layout.decor) {
        if (!passes.includes(pass_id)) continue;
        expect(lots.some((lot) => rectContainsCell(lot, x, z))).toBe(false);
        if (dy < 3) {
          expect(["road", "lane", "trail", "path"]).not.toContain(cells.usageAt(x, z));
        }
      }
    }
  });

  test("leave every street, footpath and villager within a walk of the square", () => {
    for (const { layout } of villageTestLayouts()) {
      const { bounds } = layout;
      const blocked = new Set(
        layout.decor
          .filter(({ dy, block_type }) => dy < 2 && getBlockTypeDefinition(block_type).solid)
          .map(({ x, z }) => villageCellKey(x, z)),
      );
      const reached = new Set<number>();
      // From the first main road's mouth: the centrepiece stands in the middle
      const [first] = layout.roads;
      const { axis, start } = villageStreetRun(first!);
      const queue: [number, number][] = [axis === "x" ? [start, 0] : [0, start]];
      while (queue.length > 0) {
        const [x, z] = queue.pop()!;
        const key = villageCellKey(x, z);
        if (reached.has(key) || blocked.has(key) || !rectContainsCell(bounds, x, z) || layout.cells.usageAt(x, z) === "building") continue;
        reached.add(key);
        queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
      }
      for (const [x, z] of [
        ...layout.roads.flatMap(({ rect }) => cellsOf(rect)),
        ...[...layout.buildings, ...layout.plots].flatMap(({ path }) => path),
        ...layout.residents.map((post) => [post.x, post.z] as const),
      ]) {
        expect(reached.has(villageCellKey(x, z))).toBe(true);
      }
    }
  });

  test("lay the same village the same way every time, and nothing where the spec has no streetscape", () => {
    const { definition, layout, seed } = villageTestLayouts()[0]!;
    const again = decorateVillage(definition.village, layout, seed, VILLAGE_DECOR_PASSES);
    expect(again.decor).toEqual([...layout.decor]);
    expect([...again.surfaces]).toEqual([...layout.surfaces]);
    const bare = decorateVillage({ ...definition.village, streetscape: undefined }, layout, seed);
    // The lamp posts and the yards need no streetscape; the passes over its public ground lay nothing
    const streetscape = new Set<string>([
      PAVING_PASS_ID,
      SQUARE_FURNITURE_PASS_ID,
      VILLAGE_GATES_PASS_ID,
      STREET_GREENERY_PASS_ID,
      OPEN_GROUND_PASS_ID,
    ]);
    expect(bare.decor.filter(({ pass_id }) => streetscape.has(pass_id))).toEqual([]);
    expect(bare.decor.some(({ pass_id }) => pass_id === "lamp_posts")).toBe(true);
  });
});
