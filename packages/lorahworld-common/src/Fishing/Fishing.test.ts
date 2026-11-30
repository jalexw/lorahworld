import { describe, expect, test } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import { getItemTypeDefinition, isItemTypeId } from "@/Inventory";
import { FISHING_ITEM_TYPE_IDS } from "@/Inventory/fishing-item-types";
import { listRecipesUsing } from "@/Crafting";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import {
  FISHING_CAST_REACH,
  FISH_BITE_MAX_WAIT_SECONDS,
  FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS,
  FISH_BITE_MIN_WAIT_SECONDS,
  FISH_BITE_WINDOW_SECONDS,
  NEUTRAL_FISHING_MODIFIERS,
  checkFishingCast,
  classifyFishingClimate,
  fishingCatchBaseWeight,
  fishingTimeOfDay,
  getFishBiteWindowSeconds,
  getFishingCatchDefinition,
  getFishingCatchShares,
  listFishingCatches,
  listFishingCatchesOf,
  raycastWaterSurface,
  resolveFishingModifiers,
  rollFishBiteWaitSeconds,
  rollFishingCatch,
  type FishingCatchKind,
  type IFishingModifiers,
  type IFishingWater,
} from "./index";

const MILD_SHALLOWS: IFishingWater = { depth: 1.5, climate: "mild", time: "day", raining: false };
const MILD_DEEP: IFishingWater = { depth: 6, climate: "mild", time: "day", raining: false };
const COLD: IFishingWater = { depth: 4, climate: "cold", time: "day", raining: false };
const NIGHT: IFishingWater = { ...MILD_DEEP, time: "night" };

function shareOf(water: IFishingWater, catch_id: string, modifiers?: IFishingModifiers): number {
  return getFishingCatchShares(water, modifiers).find((entry) => entry.catch_id === catch_id)?.share ?? 0;
}

/** Sums each catch kind's share in a water. */
function kindShares(water: IFishingWater, modifiers?: IFishingModifiers): Record<FishingCatchKind, number> {
  const totals: Record<FishingCatchKind, number> = { fish: 0, junk: 0, treasure: 0 };
  for (const { catch_id, share } of getFishingCatchShares(water, modifiers)) {
    totals[getFishingCatchDefinition(catch_id).kind] += share;
  }
  return totals;
}

/**
 * A 40 × 40 world under water at 0: the bed at `floor` east of x = 0, dry
 * land at 1 west of it, with stone blocks at `cells`.
 */
function lake(floor: number, cells: readonly BlockCellPosition[] = [], frozen = false): IWorldCollision {
  const tiles = [-20, 0].flatMap((x) =>
    [-20, 0].map((z) =>
      createHeightfieldTerrain({
        id: crypto.randomUUID(),
        terrain_type: "SAND",
        origin_x: x,
        origin_z: z,
        width: 20,
        length: 20,
        heightAt: (px: number) => (px >= 0 ? floor : 1),
        water: { level: 0, frozen },
      }),
    ),
  );
  return createWorldCollision(tiles, cells.map((cell) => createWorldBlock("STONE", cell)), 20);
}

describe("the catch registry", () => {
  test("every catch brings up a real item, bites somewhere and earns experience", () => {
    for (const definition of listFishingCatches()) {
      expect(isItemTypeId(definition.item_type_id)).toBe(true);
      expect(definition.experience).toBeGreaterThan(0);
      expect(definition.habitats.length).toBeGreaterThan(0);
      const quantities = typeof definition.quantity === "number" ? [definition.quantity] : definition.quantity;
      for (const quantity of quantities) {
        expect(Number.isInteger(quantity) && quantity > 0).toBe(true);
      }
      const somewhere = [MILD_SHALLOWS, MILD_DEEP, COLD, NIGHT].some(
        (water) => fishingCatchBaseWeight(definition, water) > 0,
      );
      expect(somewhere).toBe(true);
    }
  });

  test("every fish item is caught by fishing, and every fish but the pufferfish is food", () => {
    for (const item_type_id of FISHING_ITEM_TYPE_IDS) {
      if (item_type_id === "fishing_rod") {
        continue;
      }
      expect(listFishingCatchesOf(item_type_id).length).toBeGreaterThan(0);
      const action = getItemTypeDefinition(item_type_id).use_action;
      if (item_type_id === "pufferfish") {
        expect(action).toBeUndefined();
        expect(listRecipesUsing("pufferfish").length).toBeGreaterThan(0);
      } else {
        expect(action?.kind).toBe("consume");
      }
    }
    expect(getItemTypeDefinition("fishing_rod").use_action?.kind).toBe("fish");
  });

  test("each water's shares add up, perch in the shallows, bass in the deep", () => {
    for (const water of [MILD_SHALLOWS, MILD_DEEP, COLD, NIGHT]) {
      const total = getFishingCatchShares(water).reduce((sum, entry) => sum + entry.share, 0);
      expect(total).toBeCloseTo(1, 9);
      expect(kindShares(water).fish).toBeGreaterThan(0.75);
    }
    expect(shareOf(MILD_SHALLOWS, "perch")).toBeGreaterThan(shareOf(MILD_DEEP, "perch"));
    expect(shareOf(MILD_DEEP, "bass")).toBeGreaterThan(shareOf(MILD_SHALLOWS, "bass") * 3);
    expect(shareOf(MILD_SHALLOWS, "pufferfish")).toBe(0);
    expect(shareOf(MILD_DEEP, "pufferfish")).toBeGreaterThan(0);
  });

  test("salmon run in cold water, the moonfish rises only by night", () => {
    expect(shareOf(COLD, "salmon")).toBeGreaterThan(0.25);
    expect(shareOf(MILD_DEEP, "salmon")).toBeLessThan(0.05);
    expect(shareOf(COLD, "pufferfish")).toBe(0);
    expect(shareOf(COLD, "water_lily")).toBe(0);
    expect(shareOf(MILD_DEEP, "moonfish")).toBe(0);
    expect(shareOf(NIGHT, "moonfish")).toBeGreaterThan(0.1);
  });

  test("luck draws up treasure and the golden carp, and less junk", () => {
    const lucky: IFishingModifiers = { ...NEUTRAL_FISHING_MODIFIERS, luck: 1 };
    const plain = kindShares(MILD_DEEP);
    const blessed = kindShares(MILD_DEEP, lucky);
    expect(blessed.treasure).toBeGreaterThan(plain.treasure * 1.7);
    expect(blessed.junk).toBeLessThan(plain.junk * 0.6);
    expect(shareOf(MILD_DEEP, "golden_carp", lucky)).toBeGreaterThan(shareOf(MILD_DEEP, "golden_carp") * 1.7);
  });
});

describe("rolling a catch", () => {
  test("follows the shares, roll by roll", () => {
    const shares = getFishingCatchShares(MILD_SHALLOWS);
    let cumulative = 0;
    for (const { catch_id, share } of shares) {
      const middle = cumulative + share / 2;
      const caught = rollFishingCatch(MILD_SHALLOWS, NEUTRAL_FISHING_MODIFIERS, () => middle);
      expect(caught.catch_id).toBe(catch_id);
      expect(caught.item_type_id).toBe(getFishingCatchDefinition(catch_id).item_type_id);
      cumulative += share;
    }
  });

  test("rolls a quantity in range, and a second fish now and then", () => {
    const arrows = getFishingCatchDefinition("sunken_arrows");
    const [min, max] = arrows.quantity as readonly [number, number];
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      const caught = rollFishingCatch(MILD_DEEP, { ...NEUTRAL_FISHING_MODIFIERS, luck: 3 }, random);
      if (caught.catch_id === "sunken_arrows") {
        expect(caught.quantity).toBeGreaterThanOrEqual(min);
        expect(caught.quantity).toBeLessThanOrEqual(max);
      }
    }
    const doubled = { ...NEUTRAL_FISHING_MODIFIERS, double_catch_chance: 0.9 };
    // The first roll picks the perch (the shallows' first catch), the second doubles it
    const rolls = [0.01, 0.5];
    const caught = rollFishingCatch(MILD_SHALLOWS, doubled, () => rolls.shift() ?? 0.5);
    expect(caught.catch_id).toBe("perch");
    expect(caught.quantity).toBe(2);
  });
});

describe("bites", () => {
  test("come after a wait in range, sooner in the rain and for a patient angler", () => {
    expect(rollFishBiteWaitSeconds({ rebite: false, raining: false }, NEUTRAL_FISHING_MODIFIERS, () => 0)).toBe(
      FISH_BITE_MIN_WAIT_SECONDS,
    );
    const longest = rollFishBiteWaitSeconds({ rebite: false, raining: false }, NEUTRAL_FISHING_MODIFIERS, () => 0.999999);
    expect(longest).toBeCloseTo(FISH_BITE_MAX_WAIT_SECONDS, 3);
    const dry = rollFishBiteWaitSeconds({ rebite: false, raining: false }, NEUTRAL_FISHING_MODIFIERS, () => 0.5);
    const wet = rollFishBiteWaitSeconds({ rebite: false, raining: true }, NEUTRAL_FISHING_MODIFIERS, () => 0.5);
    expect(wet).toBeLessThan(dry);
    const patient = resolveFishingModifiers({
      fishing: { experience: 10_000, ranks: { patient_angler: 3 } },
    });
    expect(patient.bite_wait_multiplier).toBeCloseTo(0.7, 9);
    expect(rollFishBiteWaitSeconds({ rebite: false, raining: false }, patient, () => 0.5)).toBeCloseTo(dry * 0.7, 9);
    // Never sooner than the floor, however patient
    const sage: IFishingModifiers = { ...NEUTRAL_FISHING_MODIFIERS, bite_wait_multiplier: 0.01 };
    expect(rollFishBiteWaitSeconds({ rebite: true, raining: true }, sage, () => 0)).toBe(
      FISH_BITE_MIN_POSSIBLE_WAIT_SECONDS,
    );
  });

  test("last a moment, longer with quick reflexes", () => {
    expect(getFishBiteWindowSeconds()).toBe(FISH_BITE_WINDOW_SECONDS);
    const quick = resolveFishingModifiers({
      fishing: { experience: 10_000, ranks: { quick_reflexes: 2, steady_line: 2 } },
    });
    expect(getFishBiteWindowSeconds(quick)).toBeCloseTo(FISH_BITE_WINDOW_SECONDS * 2, 9);
  });
});

describe("the water a float lies in", () => {
  test("is cold beside snow or ice, night after dusk", () => {
    expect(classifyFishingClimate(["SAND", "GRASS", null])).toBe("mild");
    expect(classifyFishingClimate(["SAND", "ICE"])).toBe("cold");
    expect(classifyFishingClimate(["SNOW"])).toBe("cold");
    expect(fishingTimeOfDay(0.25)).toBe("day");
    expect(fishingTimeOfDay(0.75)).toBe("night");
    expect(fishingTimeOfDay(0.5)).toBe("day"); // the sun just setting
    expect(fishingTimeOfDay(undefined)).toBe("day");
  });
});

describe("casting", () => {
  const feet = [-2, 1, 0] as const;
  const tip = [-2, 3.7, 0] as const;

  test("lands on open water deep enough within reach", () => {
    const check = checkFishingCast(lake(-4), feet, tip, 6, 1);
    expect(check).toEqual({ ok: true, float_position: [6, 0, 1], depth: 4 });
  });

  test("refuses land, ice, the shallows, out of reach and through a wall", () => {
    expect(checkFishingCast(lake(-4), feet, tip, -6, 0)).toEqual({ ok: false, reason: "no_water" });
    expect(checkFishingCast(lake(-4, [], true), feet, tip, 6, 0)).toEqual({ ok: false, reason: "no_water" });
    expect(checkFishingCast(lake(-0.2), feet, tip, 6, 0)).toEqual({ ok: false, reason: "too_shallow" });
    expect(checkFishingCast(lake(-4), feet, tip, feet[0] + FISHING_CAST_REACH + 1, 0)).toEqual({
      ok: false,
      reason: "too_far",
    });
    // A stone block standing in the water at the target is no water at all
    expect(checkFishingCast(lake(-4, [[6, -1, 1], [6, -2, 1], [6, -3, 1], [6, -4, 1]]), feet, tip, 6.5, 1.5)).toEqual({
      ok: false,
      reason: "too_shallow",
    });
    // A wall of stone between the angler and the water
    const wall: BlockCellPosition[] = [];
    for (let y = 0; y < 6; y++) {
      for (let z = -3; z <= 3; z++) {
        wall.push([1, y, z]);
      }
    }
    expect(checkFishingCast(lake(-4, wall), feet, tip, 6, 0)).toEqual({ ok: false, reason: "blocked" });
  });
});

describe("aiming at the water", () => {
  test("meets the surface where the sight line crosses it", () => {
    const world = lake(-4);
    const origin = [-2, 3.7, 0] as const;
    const length = Math.hypot(8, 3.7);
    const hit = raycastWaterSurface(world, origin, [8 / length, -3.7 / length, 0], 20);
    expect(hit).not.toBeNull();
    expect(hit![0]).toBeCloseTo(6, 1);
    expect(hit![1]).toBe(0);
  });

  test("never through the ground or a block, nor from under the water", () => {
    const world = lake(-4);
    // Straight down onto the dry shore
    expect(raycastWaterSurface(world, [-5, 3, 0], [0, -1, 0], 10)).toBeNull();
    // Out of reach
    expect(raycastWaterSurface(world, [-2, 3.7, 0], [8 / Math.hypot(8, 3.7), -3.7 / Math.hypot(8, 3.7), 0], 4)).toBeNull();
    // A block in the way
    const blocked = lake(-4, [[2, 1, 0], [2, 2, 0], [2, 0, 0]]);
    const length = Math.hypot(8, 3.7);
    expect(raycastWaterSurface(blocked, [-2, 3.7, 0.5], [8 / length, -3.7 / length, 0], 20)).toBeNull();
    // From under the surface
    expect(raycastWaterSurface(world, [6, -1, 0], [0, 1, 0], 5)).toBeNull();
  });
});
