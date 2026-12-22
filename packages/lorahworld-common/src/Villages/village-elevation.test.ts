import { describe, expect, test } from "bun:test";
import { getStructureDefinition } from "@/Structures";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import {
  levelVillagePads,
  rectContainsCell,
  sketchVillageGround,
  VILLAGE_RESTING_LIFT,
  villageElevation,
  villageLayoutPads,
  villagePlanLayout,
  villageSiteFootprint,
  villageSketchHeightAt,
  villageSketchRelief,
  type IVillageElevation,
  type IVillageRect,
} from ".";
import { limitRise } from "./village-elevation-field";

type TLand = (x: number, z: number) => number;

const LANDS: Readonly<Record<string, TLand>> = {
  slope: (x, z) => 6 + x * 0.17 - z * 0.08,
  hills: (x, z) => 5 + 3 * Math.sin(x / 9) * Math.cos(z / 11),
  // Steeper than a village is ever sited on: the ground must hold its bounds anyway
  scarp: (x) => (x > 8 ? 9 : 0),
};
const KINDS = ["village", "town"].map((id) => getStructureDefinition(id as never) as IVillageStructureDefinition);

function siteOn(definition: IVillageStructureDefinition, seed: number, land: TLand): IVillageSite {
  const bare: IVillageSite = { seed, centre_x: 100, centre_z: -40, floor_y: Math.round(land(100, -40)) };
  return { ...bare, ground: sketchVillageGround(villageSiteFootprint(definition, bare), land) };
}

function layoutFootprint(definition: IVillageStructureDefinition, site: IVillageSite): IVillageRect {
  const rect = villageSiteFootprint(definition, site);
  return {
    min_x: rect.min_x - site.centre_x,
    max_x: rect.max_x - site.centre_x,
    min_z: rect.min_z - site.centre_z,
    max_z: rect.max_z - site.centre_z,
  };
}

function levelledPads(definition: IVillageStructureDefinition, site: IVillageSite) {
  return levelVillagePads(villageLayoutPads(villagePlanLayout(definition, site)), site.floor_y, (x, z) =>
    villageSketchHeightAt(site.ground!, site.centre_x + x, site.centre_z + z),
  );
}

function cellCorners(elevation: IVillageElevation, x: number, z: number): number[] {
  return [
    elevation.heightAt(x, z),
    elevation.heightAt(x + 1, z),
    elevation.heightAt(x, z + 1),
    elevation.heightAt(x + 1, z + 1),
  ];
}

/** How many vertices (x, z) lies outside a rect of cells. */
function vertexGap(rect: IVillageRect, x: number, z: number): number {
  return Math.max(rect.min_x - x, x - rect.max_x - 1, rect.min_z - z, z - rect.max_z - 1, 0);
}

function forEachVillage(visit: (definition: IVillageStructureDefinition, site: IVillageSite) => void) {
  for (const definition of KINDS) {
    for (const land of Object.values(LANDS)) {
      for (let seed = 1; seed <= 8; seed++) {
        visit(definition, siteOn(definition, seed * 7919, land));
      }
    }
  }
}

describe("a village's ground", () => {
  test("is level at its floor where its site has no sketch", () => {
    const elevation = villageElevation(KINDS[0]!, { seed: 5, centre_x: 0, centre_z: 0, floor_y: 3 });
    expect([elevation.heightAt(0.5, 0.5), elevation.heightAt(-90, 40), elevation.cellY(12, -7)]).toEqual([3, 3, 3]);
    for (const building of villagePlanLayout(KINDS[0]!, { seed: 5, centre_x: 0, centre_z: 0, floor_y: 3 }).buildings) {
      expect(elevation.buildingY(building)).toBe(3);
    }
  });

  test("is flat under every pad, its margin giving way only to a neighbour at another level", () => {
    forEachVillage((definition, site) => {
      const elevation = villageElevation(definition, site);
      const pads = levelledPads(definition, site);
      expect(pads[0]!.level).toBe(site.floor_y);
      for (const pad of pads) {
        expect(Number.isInteger(pad.level)).toBe(true);
        const rivals = pads.filter((other) => other.level !== pad.level);
        for (let z = pad.rect.min_z; z <= pad.rect.max_z + 1; z++) {
          for (let x = pad.rect.min_x; x <= pad.rect.max_x + 1; x++) {
            const crowded = rivals.some((other) => vertexGap(other.rect, x, z) < 2 * Math.abs(other.level - pad.level));
            if (!crowded || pad.core.some((rect) => vertexGap(rect, x, z) === 0)) {
              expect(elevation.heightAt(x, z)).toBe(pad.level);
            }
          }
        }
      }
      const layout = villagePlanLayout(definition, site);
      for (const building of [layout.centrepiece, ...layout.stalls]) {
        expect(elevation.buildingY(building)).toBe(site.floor_y);
      }
      villageLayoutPads(layout).forEach((pad, index) => {
        if (pad.building) {
          expect(elevation.buildingY(pad.building)).toBe(pads[index]!.level);
        }
      });
    });
  });

  test("never rises more than half a block across a cell, but between two houses a cell apart", () => {
    forEachVillage((definition, site) => {
      const elevation = villageElevation(definition, site);
      const footprint = layoutFootprint(definition, site);
      const cores = levelledPads(definition, site).flatMap(({ core, level }) => core.map((rect) => ({ rect, level })));
      let steep = 0;
      const cells = (footprint.max_x - footprint.min_x + 1) * (footprint.max_z - footprint.min_z + 1);
      for (let z = footprint.min_z; z <= footprint.max_z; z++) {
        for (let x = footprint.min_x; x <= footprint.max_x; x++) {
          const corners = cellCorners(elevation, x, z);
          const rise = Math.max(...corners) - Math.min(...corners);
          // A block rests in the cell holding its lowest ground — or just clear of it, not sunk to its top
          expect(elevation.cellY(x, z)).toBe(Math.floor(Math.min(...corners) + VILLAGE_RESTING_LIFT));
          if (rise > 0.5 + 1e-9) {
            steep++;
            expect(rise).toBe(1);
            const touching = cores.filter(({ rect }) =>
              [0, 1, 2, 3].some((c) => vertexGap(rect, x + (c & 1), z + (c >> 1)) === 0),
            );
            expect(new Set(touching.map(({ level }) => level)).size).toBe(2);
          }
        }
      }
      expect(steep / cells).toBeLessThan(0.05);
    });
  });

  test("steps its houses up a hillside, near the land where they stand", () => {
    const hillside: TLand = (x, z) => 6 + x * 0.13 - z * 0.05;
    for (let seed = 1; seed <= 8; seed++) {
      const site = siteOn(KINDS[0]!, seed * 7919, hillside);
      const pads = levelledPads(KINDS[0]!, site);
      expect(new Set(pads.map((pad) => pad.level)).size).toBeGreaterThan(1);
      const strays = pads.map(({ rect, level }) =>
        Math.abs(
          level -
            hillside(site.centre_x + (rect.min_x + rect.max_x + 1) / 2, site.centre_z + (rect.min_z + rect.max_z + 1) / 2),
        ),
      );
      // The houses round the square stand at its level, and each ring beyond
      // them a block further off it: on a hillside this steep that leaves a
      // dense village a block and a half from the land on average.
      expect(strays.reduce((sum, stray) => sum + stray, 0) / strays.length).toBeLessThan(1.8);
    }
  });

  test("runs on without a break, and holds its edge's height beyond it", () => {
    const site = siteOn(KINDS[0]!, 7919, LANDS.hills!);
    const elevation = villageElevation(KINDS[0]!, site);
    const footprint = layoutFootprint(KINDS[0]!, site);
    for (let x = footprint.min_x - 2; x < footprint.max_x + 3; x += 0.25) {
      for (const z of [footprint.min_z - 1, -6.6, 0.3, 9.75]) {
        expect(Math.abs(elevation.heightAt(x + 0.25, z) - elevation.heightAt(x, z))).toBeLessThanOrEqual(0.25 + 1e-9);
      }
    }
    expect(elevation.heightAt(footprint.max_x + 50, 3)).toBe(elevation.heightAt(footprint.max_x + 1, 3));
  });

  test("is the same for the same plan", () => {
    const [a, b] = [1, 2].map(() => {
      const site = siteOn(KINDS[1]!, 7919, LANDS.hills!);
      return { elevation: villageElevation(KINDS[1]!, site), footprint: layoutFootprint(KINDS[1]!, site) };
    });
    const { footprint } = a!;
    for (let z = footprint.min_z; z <= footprint.max_z; z += 3) {
      for (let x = footprint.min_x; x <= footprint.max_x; x++) {
        expect(a!.elevation.heightAt(x, z)).toBe(b!.elevation.heightAt(x, z));
      }
    }
  });
});

describe("limiting a grid's rise", () => {
  test("lowers each height to the least its every other vertex allows", () => {
    const [columns, rows] = [9, 7];
    const heights = Float64Array.from({ length: columns * rows }, (_, i) => (i * 7919) % 613);
    const limited = limitRise(heights, columns, rows, 50);
    limited.forEach((height, index) => {
      const least = heights.reduce((most, other, from) => {
        const dx = Math.abs((index % columns) - (from % columns));
        const dz = Math.abs(Math.floor(index / columns) - Math.floor(from / columns));
        return Math.min(most, other + 50 * Math.max(dx, dz));
      }, Infinity);
      expect(height).toBe(least);
    });
  });
});

describe("a village's sketch of its land", () => {
  const rect: IVillageRect = { min_x: -5, max_x: 20, min_z: 3, max_z: 14 };
  const sketch = sketchVillageGround(rect, (x, z) => x * 0.25 + z);

  test("covers the whole rect and reads back the land between its samples", () => {
    expect(sketch.origin_x + (sketch.columns - 1) * sketch.step).toBeGreaterThanOrEqual(21);
    expect(sketch.origin_z + (sketch.rows - 1) * sketch.step).toBeGreaterThanOrEqual(15);
    expect(sketch.heights.length).toBe(sketch.columns * sketch.rows);
    expect(villageSketchHeightAt(sketch, 6, 9.5)).toBeCloseTo(11, 6);
    expect(villageSketchHeightAt(sketch, -50, 3)).toBe(sketch.heights[0]!);
    expect(rectContainsCell(rect, sketch.origin_x, sketch.origin_z)).toBe(true);
  });

  test("knows how high it lies and how steeply it rises", () => {
    const relief = villageSketchRelief(sketch);
    expect(relief.lowest).toBe(1.75);
    expect(relief.steepest_step).toBe(4);
    expect(relief.highest).toBe(Math.max(...sketch.heights));
  });
});
