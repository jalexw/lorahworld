import { describe, expect, test } from "bun:test";
import { getStructureDefinition } from "@/Structures";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import {
  planSpawnTown,
  planVillageSite,
  villageMaxReach,
  villagePlanLayout,
  villageSiteFootprint,
  villageSiteStartRange,
  type IVillageRollingLand,
  type TVillageLand,
} from ".";

const VILLAGE = getStructureDefinition("village") as IVillageStructureDefinition;
const TOWN = getStructureDefinition("town") as IVillageStructureDefinition;

const rolling = (heightAt: IVillageRollingLand["heightAt"], extra: Partial<IVillageRollingLand> = {}): TVillageLand => ({
  kind: "rolling",
  isBuildable: () => true,
  heightAt,
  min_height: 0,
  max_rise: 9,
  max_step_rise: 1.6,
  ...extra,
});
const plan = (land: TVillageLand) => planVillageSite(VILLAGE, 7, 30, -20, 10, land);

describe("siting a village", () => {
  test("takes gentle rolling land, its square at the land's level, sketched from edge to edge", () => {
    const site = plan(rolling((x) => 4 + (x - 300) * 0.1))!.village!;
    expect(site.floor_y).toBe(Math.round(4 + (site.centre_x + 0.5 - 300) * 0.1));
    const footprint = villageSiteFootprint(VILLAGE, site);
    expect([footprint.min_x, footprint.min_z].map((min) => Math.floor(min / 10))).toEqual([30, -20]);
    expect([site.ground!.origin_x, site.ground!.origin_z]).toEqual([footprint.min_x, footprint.min_z]);
  });

  test("refuses land too low, too high a rise, too steep a step or a chunk it may not build on", () => {
    expect(plan(rolling(() => -0.1))).toBeNull();
    expect(plan(rolling((x) => 4 + (x - 300) * 0.35))).toBeNull();
    expect(plan(rolling((x) => (x > 320 ? 6 : 4)))).toBeNull();
    expect(plan(rolling(() => 4, { isBuildable: (cx) => cx !== 31 }))).toBeNull();
    expect(plan(rolling(() => 4))).not.toBeNull();
  });

  test("held to a span, ends within it however it is rolled, and starts in its own chunk still", () => {
    const widest = villageMaxReach(VILLAGE) * 2 + 1;
    expect(villageSiteStartRange(VILLAGE, 10)).toBe(10);
    expect(villageSiteStartRange(VILLAGE, 10, widest + 40)).toBe(10);
    expect(villageSiteStartRange(VILLAGE, 10, widest + 2)).toBe(3);
    expect(villageSiteStartRange(VILLAGE, 10, widest - 5)).toBe(1);
    const span = widest + 2;
    const starts = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const site = planVillageSite(VILLAGE, seed, 30, -20, 10, rolling(() => 4), span)!.village!;
      const footprint = villageSiteFootprint(VILLAGE, site);
      for (const [min, max, origin] of [
        [footprint.min_x, footprint.max_x, 300],
        [footprint.min_z, footprint.max_z, -200],
      ] as const) {
        expect(min).toBeGreaterThanOrEqual(origin);
        expect(max).toBeLessThan(origin + span);
        starts.add(min - origin);
      }
    }
    expect([...starts].sort()).toEqual([0, 1, 2]);
  });

  test("on terraces, takes only chunks all level at one height, and sketches nothing", () => {
    const terraced = (levels: (cx: number) => [number, number]): TVillageLand => ({
      kind: "terraced",
      chunk: (cx) => ({ buildable: true, base_cell_y: levels(cx)[0], top_cell_y: levels(cx)[1] }),
    });
    const site = plan(terraced(() => [2, 2]))!.village!;
    expect(site.floor_y).toBe(2);
    expect(site.ground).toBeUndefined();
    expect(plan(terraced((cx) => (cx === 31 ? [3, 3] : [2, 2])))).toBeNull();
    expect(plan(terraced((cx) => (cx === 31 ? [2, 3] : [2, 2])))).toBeNull();
  });
});

describe("siting the spawn town", () => {
  test("stands at the origin, held to the ground it is given", () => {
    const site = planSpawnTown(TOWN, 7, { floor_y: 1, max_extent: 25, heightAt: () => 1.2 }).village!;
    expect([site.centre_x, site.centre_z, site.floor_y]).toEqual([0, 0, 1]);
    const { bounds } = villagePlanLayout(TOWN, site);
    expect(Math.max(-bounds.min_x, -bounds.min_z, bounds.max_x, bounds.max_z)).toBeLessThanOrEqual(25);
    expect(site.ground!.heights.every((height) => height === 1.2)).toBe(true);
    expect(planSpawnTown(TOWN, 7, { floor_y: 0, max_extent: 38 }).village!.ground).toBeUndefined();
  });
});
