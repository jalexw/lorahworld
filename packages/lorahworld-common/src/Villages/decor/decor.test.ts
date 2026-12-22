import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import type { IVillageSite } from "@/Structures/StructureType";
import { isCellKeptBareByVillage, villageSurfaceAt } from "../village-ground";
import { villageBuildingRect } from "../village-building";
import { villageCellKey, villageCellOfKey, villageCellUses, villagePlanCells, type TVillageCellUse } from "../village-cells";
import { rectContainsCell } from "../village-rect";
import { VILLAGE_TEST_KINDS, VILLAGE_TEST_TIMEOUT_MS, villageBiomeTestLayouts, villageTestLayouts } from "@/tests/village-test-layouts";
import {
  VILLAGE_DECOR_PASSES,
  VILLAGE_OVERHEAD_CLEARANCE,
  decorateVillage,
  villageFreeGround,
  type IVillageDecorPass,
} from ".";

// Every test here walks a hundred and twenty villages and towns
setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

describe("a village's decor", () => {
  test("keeps the rules every pass must, whatever it lays", () => {
    const passes = new Map(VILLAGE_DECOR_PASSES.map((pass) => [pass.pass_id, pass]));
    expect(passes.size).toBe(VILLAGE_DECOR_PASSES.length);
    for (const { definition, layout } of [...villageTestLayouts(), ...villageBiomeTestLayouts()]) {
      const { keep_clear } = definition.village;
      const plan_cells = villagePlanCells(definition.village, layout);
      const structures = [layout.centrepiece, ...layout.stalls, ...layout.buildings, ...layout.plots].map(villageBuildingRect);
      const laid = new Set<string>();
      for (const block of layout.decor) {
        const { x, z, dy, rest_x = x, rest_z = z } = block;
        const pass = passes.get(block.pass_id)!;
        // Inside the village, each cell once, off the ground kept clear and out of every building
        expect(rectContainsCell(layout.bounds, x, z) && rectContainsCell(layout.bounds, rest_x, rest_z)).toBe(true);
        expect(laid.has(`${x},${dy},${z}`)).toBe(false);
        laid.add(`${x},${dy},${z}`);
        expect(keep_clear !== undefined && rectContainsCell(keep_clear, x, z)).toBe(false);
        expect(structures.some((rect) => rectContainsCell(rect, x, z))).toBe(false);
        // Nothing on a villager's spot, nor above it
        expect(layout.residents.some((post) => post.x === x && post.z === z)).toBe(false);
        // On open ground only where its pass says so — or hanging high enough to walk under
        const use: TVillageCellUse = plan_cells.usageAt(x, z);
        const allowed: readonly TVillageCellUse[] = [...villageFreeGround, ...(pass.stands_on ?? [])];
        expect(allowed.includes(use) || (pass.hangs_over === true && dy >= VILLAGE_OVERHEAD_CLEARANCE)).toBe(true);
        expect(dy).toBeGreaterThanOrEqual(0);
        // Blocks a pass names have to be ones there are
        expect(getBlockTypeDefinition(block.block_type)).toBeDefined();
      }
      for (const key of layout.surfaces.keys()) {
        expect(rectContainsCell(layout.bounds, ...villageCellOfKey(key))).toBe(true);
      }
    }
  });

  test("surfaces the square, the streets, the trails and every footpath, and keeps them bare", () => {
    for (const { definition, layout, seed, max_extent } of villageTestLayouts().slice(0, 50)) {
      const site: IVillageSite = { seed, centre_x: 300, centre_z: -170, floor_y: 4, max_extent };
      const surfaceAt = (x: number, z: number) => villageSurfaceAt(definition, site, 300 + x, z - 170);
      const paved = ["COBBLESTONE", "GRAVEL", "DIRT"];
      expect(paved).toContain(surfaceAt(0, 0)!);
      expect(surfaceAt(layout.bounds.max_x + 1, 0)).toBeNull();
      for (const [x, z] of [
        ...layout.roads.map(({ rect }) => [rect.min_x, rect.max_z] as const),
        ...layout.trails.flatMap(({ cells, patches }) => [...cells, ...patches]),
        ...[...layout.buildings, ...layout.plots].flatMap(({ path }) => path),
      ]) {
        expect(paved).toContain(surfaceAt(x, z)!);
        expect(isCellKeptBareByVillage(definition, site, 300 + x, z - 170)).toBe(true);
      }
      for (const [x, z] of layout.lamp_posts) {
        expect(isCellKeptBareByVillage(definition, site, 300 + x, z - 170)).toBe(true);
      }
    }
  });
});

describe("a decor pass", () => {
  const { village: spec } = VILLAGE_TEST_KINDS[1]!;
  const { layout: plan, seed } = villageTestLayouts().find(({ definition }) => definition.structure_id === "town")!;
  const run = (...passes: IVillageDecorPass[]) => decorateVillage(spec, plan, seed, passes);
  /** The first cell put to a use, walking the village. */
  const cellUsed = (use: TVillageCellUse): [number, number] => {
    const cells = villagePlanCells(spec, plan);
    for (let z = plan.bounds.min_z; z <= plan.bounds.max_z; z++) {
      for (let x = plan.bounds.min_x; x <= plan.bounds.max_x; x++) {
        if (cells.usageAt(x, z) === use) return [x, z];
      }
    }
    throw new Error(`no cell is ${use}`);
  };
  const stand = (x: number, z: number, dy: number = 0) => ({ block_type: "OAK_FENCE" as const, x, z, dy });

  test("stands things on free ground, and on open ground only when it says so", () => {
    const tried = (pass: Partial<IVillageDecorPass>, dy: number): string[] => {
      const stood = new Set<TVillageCellUse>();
      run({
        pass_id: "try",
        ...pass,
        run: ({ put }) => {
          for (const use of villageCellUses.filter((use) => use !== "decor")) {
            if (put(stand(...cellUsed(use), dy))) stood.add(use);
          }
        },
      });
      return [...stood].sort();
    };
    const free: string[] = [...villageFreeGround].sort();
    const everywhere: string[] = [...free, "lane", "path", "road", "square", "trail"].sort();
    expect(tried({}, 0)).toEqual(free);
    expect(tried({ stands_on: ["lane"] }, 0)).toEqual([...free, "lane"].sort());
    expect(tried({}, VILLAGE_OVERHEAD_CLEARANCE)).toEqual(free);
    expect(tried({ hangs_over: true }, VILLAGE_OVERHEAD_CLEARANCE)).toEqual(everywhere);
    expect(tried({ hangs_over: true }, VILLAGE_OVERHEAD_CLEARANCE - 1)).toEqual(free);
  });

  test("never builds on what another stood there, but may on its own", () => {
    const [x, z] = cellUsed("unbuilt");
    const results: boolean[] = [];
    const { decor, cells } = run(
      { pass_id: "first", run: ({ put }) => void results.push(put(stand(x, z)), put(stand(x, z)), put(stand(x, z, 1))) },
      { pass_id: "second", run: ({ put, reserve }) => void results.push(put(stand(x, z, 2)), reserve(x, z)) },
    );
    expect(results).toEqual([true, false, true, false, false]);
    expect(decor.map(({ pass_id, dy }) => [pass_id, dy])).toEqual([["first", 0], ["first", 1]]);
    expect(cells.usageAt(x, z)).toBe("decor");
  });

  test("lays all of a thing or none of it, and nothing where another kept the ground clear", () => {
    const [x, z] = cellUsed("unbuilt");
    const [road_x, road_z] = cellUsed("road");
    const results: boolean[] = [];
    const { decor } = run(
      { pass_id: "first", run: ({ putAll }) => void results.push(putAll([stand(x, z), stand(road_x, road_z)])) },
      { pass_id: "second", run: ({ reserve }) => void results.push(reserve(x, z)) },
      { pass_id: "third", run: ({ put }) => void results.push(put(stand(x, z))) },
    );
    expect(results).toEqual([false, true, false]);
    expect(decor).toEqual([]);
  });

  test("surfaces the ground it may, the streets and the square only when it says so", () => {
    const results: boolean[] = [];
    const [x, z] = cellUsed("unbuilt");
    const { surfaces } = run(
      { pass_id: "a", run: ({ surface }) => void results.push(surface(x, z, "SAND"), surface(...cellUsed("road"), "SAND"), surface(...cellUsed("building"), "SAND")) },
      { pass_id: "b", stands_on: ["road"], run: ({ surface }) => void results.push(surface(...cellUsed("road"), "SAND")) },
    );
    expect(results).toEqual([true, false, false, true]);
    expect(surfaces.get(villageCellKey(x, z))).toBe("SAND");
  });

  test("has rolls of its own, whatever passes run before it", () => {
    const rolls = (...before: IVillageDecorPass[]): number[] => {
      const rolled: number[] = [];
      run(...before, { pass_id: "rolls", run: ({ random }) => void rolled.push(random(), random()) });
      return rolled;
    };
    expect(rolls({ pass_id: "other", run: ({ random }) => void random() })).toEqual(rolls());
    expect(rolls()).not.toEqual([]);
  });

  test("knows whose lot it stands on", () => {
    const lot = plan.buildings.find(({ setback }) => setback > 0)!;
    run({
      pass_id: "ask",
      run: ({ buildingAt, doorstep, lotRect, isBeforeDoor, isAtRoadEdge, usageAt }) => {
        const step = doorstep(lot);
        expect(buildingAt(step.x - step.dx, step.z - step.dz)).toBe(lot);
        expect(buildingAt(step.x, step.z)).toBeNull();
        expect(isBeforeDoor(step.x, step.z, 0)).toBe(true);
        expect(usageAt(step.x, step.z)).toBe("path");
        const [x, z] = lot.path[lot.path.length - 1]!;
        expect(rectContainsCell(lotRect(lot), x, z)).toBe(true);
        expect(isAtRoadEdge(x, z)).toBe(true);
      },
    });
    expect.assertions(6);
  });
});
