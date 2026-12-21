import { describe, expect, test } from "bun:test";
import { blockCellKey } from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  VILLAGE_BACK_LOT_CLEARANCE,
  cellDistanceToRect,
  growRect,
  nearestVillageRoad,
  planVillageLayout,
  rectContainsCell,
  rectsOverlap,
  villageBlocks,
  villageBuildingFrontPost,
  villageBuildingRect,
  villageDoorstep,
  villageLayoutPads,
  villageSiteFootprint,
  villageStreetRun,
  type IVillageLayout,
  type IVillageRect,
} from ".";
import { VILLAGE_TEST_KINDS, villageTestLayouts, type IVillageTestLayout } from "@/tests/village-test-layouts";

function forEachLayout(visit: (tested: IVillageTestLayout) => void) {
  villageTestLayouts().forEach(visit);
}

const isWithin = (outer: IVillageRect, inner: IVillageRect): boolean =>
  inner.min_x >= outer.min_x && inner.max_x <= outer.max_x && inner.min_z >= outer.min_z && inner.max_z <= outer.max_z;
const lotsOf = (layout: IVillageLayout) => [...layout.buildings, ...layout.plots];

/** The middle value of some numbers. */
const median = (values: number[]): number => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

describe("a village's layout", () => {
  test("is the same for the same seed and extent", () => {
    for (const definition of VILLAGE_TEST_KINDS) {
      for (const extent of [undefined, 26]) {
        expect(planVillageLayout(definition.village, 99, extent)).toEqual(planVillageLayout(definition.village, 99, extent));
      }
    }
  });

  test("keeps all of it inside its extent, every lot off the square, the streets and the trails, and apart from the others", () => {
    forEachLayout(({ definition, layout, max_extent }) => {
      const limit = max_extent ?? definition.village.max_extent;
      expect(isWithin({ min_x: -limit, min_z: -limit, max_x: limit, max_z: limit }, layout.bounds)).toBe(true);
      const open = [layout.square, ...layout.roads.map((road) => road.rect), ...layout.trails.map((trail) => trail.rect)];
      const rects = lotsOf(layout).map(villageBuildingRect);
      rects.forEach((rect, i) => {
        expect(isWithin(layout.bounds, growRect(rect, 1))).toBe(true);
        expect(open.some((ground) => rectsOverlap(rect, ground, 1))).toBe(false);
        expect(rects.slice(i + 1).some((other) => rectsOverlap(rect, other, 1))).toBe(false);
      });
    });
  });

  test("joins every door to the square, a street or a trail by a footpath nothing stands on", () => {
    forEachLayout(({ layout }) => {
      const trails = new Set(layout.trails.flatMap((trail) => trail.cells).map(([x, z]) => `${x},${z}`));
      const isOpen = (x: number, z: number): boolean =>
        [layout.square, ...layout.roads.map((road) => road.rect)].some((rect) => rectContainsCell(rect, x, z)) ||
        trails.has(`${x},${z}`);
      const rects = lotsOf(layout).map(villageBuildingRect);
      for (const lot of lotsOf(layout)) {
        const step = villageDoorstep(lot);
        expect(lot.path[0]).toEqual([step.x, step.z]);
        const leads_there = lot.path.every(([x, z], i) => {
          const next = lot.path[i + 1];
          return next
            ? Math.abs(next[0] - x) + Math.abs(next[1] - z) === 1
            : ([[0, 1], [1, 0], [0, -1], [-1, 0]] as const).some(([dx, dz]) => isOpen(x + dx, z + dz));
        });
        expect(leads_there).toBe(true);
        expect(lot.path.some(([x, z]) => rects.some((rect) => rectContainsCell(rect, x, z)))).toBe(false);
        // ...and the spot a villager stands on before it is just in front of it
        const post = villageBuildingFrontPost(lot);
        expect(rectContainsCell(villageBuildingRect(lot), post.x - step.dx, post.z - step.dz)).toBe(true);
      }
    });
  });

  test("sets its farm plots two cells clear of everything else", () => {
    forEachLayout(({ layout }) => {
      layout.plots.forEach((plot, i) => {
        const rect = villageBuildingRect(plot);
        const others = [
          layout.square,
          ...[...layout.roads, ...layout.trails].map((street) => street.rect),
          ...[...layout.buildings, ...layout.plots.slice(i + 1)].map(villageBuildingRect),
        ];
        expect(others.some((other) => rectsOverlap(rect, other, VILLAGE_BACK_LOT_CLEARANCE.plot))).toBe(false);
      });
    });
  });

  test("branches its lanes off other streets, room for a lot between them", () => {
    forEachLayout(({ definition, layout }) => {
      const { lanes } = definition.village;
      layout.roads.forEach((road, i) => {
        const others = layout.roads.filter((other) => other !== road);
        expect(others.some((other) => rectsOverlap(other.rect, road.rect))).toBe(false);
        expect(rectsOverlap(layout.square, road.rect)).toBe(false);
        if (road.kind === "main") {
          expect(i).toBeLessThan(4);
          return;
        }
        // Its first cells touch the street it leaves
        expect(others.some((other) => rectsOverlap(other.rect, road.rect, 1))).toBe(true);
        const { axis, low, high } = villageStreetRun(road);
        expect(high - low + 1).toBe(lanes.width);
        const spaced = growRect(road.rect, lanes.spacing);
        const beside = axis === "x" ? { ...spaced, min_x: road.rect.min_x, max_x: road.rect.max_x } : { ...spaced, min_z: road.rect.min_z, max_z: road.rect.max_z };
        expect(rectsOverlap(layout.square, beside)).toBe(false);
        expect(others.some((other) => villageStreetRun(other).axis === axis && rectsOverlap(other.rect, beside))).toBe(false);
      });
    });
  });

  test("is as large as its kind, dense in the middle and loose at the edge", () => {
    const of = (id: string) =>
      villageTestLayouts()
        .filter(({ definition, max_extent }) => definition.structure_id === id && max_extent === undefined)
        .map(({ layout }) => layout);
    const villages = of("village");
    const towns = of("town");
    expect(median(villages.map((layout) => layout.buildings.length))).toBeGreaterThanOrEqual(12);
    expect(median(towns.map((layout) => layout.buildings.length))).toBeGreaterThanOrEqual(45);
    for (const layout of villages) {
      expect(layout.buildings.length).toBeGreaterThanOrEqual(8);
      expect(layout.plots.length).toBeGreaterThanOrEqual(2);
    }
    for (const layout of towns) {
      expect(layout.buildings.length).toBeGreaterThanOrEqual(38);
      expect(layout.plots.length).toBeGreaterThanOrEqual(4);
      expect(layout.stalls.length).toBeGreaterThanOrEqual(4);
      expect(layout.roads.filter((road) => road.kind === "lane").length).toBeGreaterThanOrEqual(4);
      expect(layout.buildings.every((lot) => lot.zone !== "core" || lot.setback === 0)).toBe(true);
    }
    expect(towns.some((layout) => layout.buildings.some((lot) => lot.zone === "outer" && lot.setback > 0))).toBe(true);
  });

  test("builds mostly the houses of its style", () => {
    const share = (style_id: string, prefabs: readonly string[]): number => {
      const houses = ["cottage", "thatched_cottage", "log_cabin", "stone_house", "brick_house"];
      const built = villageTestLayouts()
        .filter(({ layout }) => layout.style.style_id === style_id)
        .flatMap(({ layout }) => layout.buildings.map(({ prefab_id }) => prefab_id))
        .filter((prefab_id) => houses.includes(prefab_id));
      return built.filter((prefab_id) => prefabs.includes(prefab_id)).length / built.length;
    };
    expect(share("thatch_and_plaster", ["thatched_cottage", "cottage"])).toBeGreaterThan(0.75);
    expect(share("stone_and_brick", ["stone_house", "brick_house"])).toBeGreaterThan(0.7);
    expect(share("timber_and_log", ["log_cabin", "cottage"])).toBeGreaterThan(0.75);
  });

  test("stands its stalls in the square, and its centrepiece where the spec puts it", () => {
    forEachLayout(({ definition, layout }) => {
      const standing = [layout.centrepiece, ...layout.stalls].map(villageBuildingRect);
      standing.forEach((rect, i) => {
        expect(isWithin(layout.square, rect)).toBe(true);
        expect(standing.slice(i + 1).some((other) => rectsOverlap(rect, other))).toBe(false);
      });
      expect([layout.centrepiece.x, layout.centrepiece.z]).toEqual([...definition.village.centrepiece_offset]);
    });
  });

  test("always has its elder, and the town every kind of villager and every landmark — all but one at the most on its plaza alone", () => {
    forEachLayout(({ definition, layout, max_extent }) => {
      const kinds = layout.residents.map((resident) => resident.npc_type_id);
      expect(kinds).toContain("village_elder");
      expect(new Set(kinds).size).toBe(kinds.length);
      if (definition.structure_id === "town") {
        expect([...kinds].sort()).toEqual(definition.village.residents.map((r) => r.npc_type_id).sort());
        const built = new Set(layout.buildings.map((building) => building.prefab_id));
        const missing = definition.village.landmarks.filter(({ prefab_id }) => !built.has(prefab_id));
        // The town hall is wider than the streets of a town held to its plaza always have room for
        expect(missing.length).toBeLessThanOrEqual(max_extent === undefined ? 0 : 1);
      }
    });
  });

  test("asks for level ground under its square, its buildings and its plots", () => {
    forEachLayout(({ layout }) => {
      const pads = villageLayoutPads(layout);
      expect(pads[0]!.rect).toEqual(layout.square);
      expect(pads.slice(1).map((pad) => pad.building)).toEqual(lotsOf(layout));
    });
  });

  test("is laid out in a moment", () => {
    const [, town] = VILLAGE_TEST_KINDS;
    const times = Array.from({ length: 30 }, (_, seed) => {
      const start = performance.now();
      planVillageLayout(town!.village, seed);
      return performance.now() - start;
    });
    // Tens of milliseconds at most; the bound leaves room for a busy machine
    expect(median(times)).toBeLessThan(100);
  });
});

describe("a village's blocks", () => {
  test("lie in its footprint, each cell once, its villagers' spots, streets and footpaths clear", () => {
    forEachLayout(({ definition, layout, seed, max_extent }) => {
      const site = { seed, centre_x: 0, centre_z: 0, floor_y: 0, max_extent };
      const blocks = villageBlocks(definition, site);
      const footprint = villageSiteFootprint(definition, site);
      const cells = new Set<string>();
      const solid = new Set<string>();
      const clear = definition.village.keep_clear;
      for (const block of blocks) {
        const [x, , z] = block.position;
        const key = blockCellKey(...block.position);
        if (!rectContainsCell(footprint, x, z) || cells.has(key) || (clear && rectContainsCell(clear, x, z))) {
          throw new Error(`${block.block_type} out of place at ${key} (seed ${seed})`);
        }
        cells.add(key);
        if (getBlockTypeDefinition(block.block_type).solid) {
          solid.add(key);
        }
      }
      const isClear = (x: number, z: number): boolean => [0, 1, 2].every((up) => !solid.has(blockCellKey(x, up, z)));
      for (const resident of layout.residents) {
        expect(isClear(resident.x, resident.z)).toBe(true);
        expect(clear !== undefined && rectContainsCell(clear, resident.x, resident.z)).toBe(false);
      }
      expect(lotsOf(layout).flatMap((lot) => lot.path).every(([x, z]) => isClear(x, z))).toBe(true);
    });
    // Every block of a hundred and twenty villages and towns: slow on a busy machine
  }, 30_000);

  test("put a lantern on every lamp post, along the lanes as along the roads", () => {
    forEachLayout(({ definition, layout, seed, max_extent }) => {
      const blocks = villageBlocks(definition, { seed, centre_x: 0, centre_z: 0, floor_y: 0, max_extent });
      const lanterns = new Set(
        blocks.filter(({ block_type }) => block_type === "LANTERN").map(({ position: [x, , z] }) => `${x},${z}`),
      );
      for (const [x, z] of layout.lamp_posts) {
        expect(lanterns.has(`${x},${z}`)).toBe(true);
        expect(cellDistanceToRect(layout.square, x, z) === 0 || nearestVillageRoad(layout, x, z)?.distance === 1).toBe(true);
      }
    });
    const lit = villageTestLayouts().filter(({ layout }) =>
      layout.lamp_posts.some(([x, z]) => nearestVillageRoad(layout, x, z)?.road.kind === "lane"),
    );
    expect(lit.length).toBeGreaterThan(villageTestLayouts().length / 2);
  });
});
