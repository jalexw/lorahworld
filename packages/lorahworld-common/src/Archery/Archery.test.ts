import { describe, expect, test } from "bun:test";
import {
  ARROW_GRAVITY,
  BOWS,
  BOW_MIN_ARROW_SPEED_FRACTION,
  BOW_MIN_DRAW_FRACTION,
  MIN_BOW_DRAW_TIME_MULTIPLIER,
  NEUTRAL_ARCHERY_MODIFIERS,
  VOLLEY_SPREAD_RADIANS,
  bowIds,
  canLooseAtDrawFraction,
  computeArrowShot,
  findAmmoSlot,
  getBowDrawFraction,
  getBowDrawSeconds,
  getBowForItemType,
  getVolleyYawOffsets,
  resolveArcheryModifiers,
} from "./index";
import { getItemTypeDefinition, isItemTypeId } from "@/Inventory";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import {
  getProjectilePositionAt,
  getProjectileVelocityAt,
  stepProjectileFlight,
} from "@/Combat/projectile-flight";
import { getExperienceForSkillLevel } from "@/SkillTrees";

const HUNTING_BOW = BOWS.hunting_bow;

describe("Bow registry", () => {
  test("every bow is an item of the same id that draws it, shooting a real item", () => {
    for (const bow_id of bowIds) {
      const bow = BOWS[bow_id];
      expect(bow.bow_id).toBe(bow_id);
      expect(bow.draw_seconds).toBeGreaterThan(0);
      expect(bow.damage).toBeGreaterThan(0);
      expect(bow.arrow_speed).toBeGreaterThan(0);
      expect(isItemTypeId(bow_id)).toBeTrue();
      expect(getItemTypeDefinition(bow_id as never).use_action).toEqual({
        kind: "bow",
        bow_id,
      });
      expect(getBowForItemType(bow_id as never)).toBe(bow);
      expect(getItemTypeDefinition(bow.ammo_item_type_id).max_stack_size).toBeGreaterThan(1);
    }
    expect(getBowForItemType("fire_staff")).toBeNull();
    expect(getBowForItemType("arrow")).toBeNull();
  });

  test("the longbow is the slower, harder, faster-flying bow", () => {
    expect(BOWS.longbow.draw_seconds).toBeGreaterThan(HUNTING_BOW.draw_seconds);
    expect(BOWS.longbow.damage).toBeGreaterThan(HUNTING_BOW.damage);
    expect(BOWS.longbow.arrow_speed).toBeGreaterThan(HUNTING_BOW.arrow_speed);
  });
});

describe("Bow shot math", () => {
  test("the draw fraction climbs from nothing to full and stays there", () => {
    expect(getBowDrawFraction(0, 1)).toBe(0);
    expect(getBowDrawFraction(0.5, 1)).toBe(0.5);
    expect(getBowDrawFraction(3, 1)).toBe(1);
    expect(getBowDrawFraction(-1, 1)).toBe(0);
  });

  test("a draw too short looses nothing", () => {
    expect(canLooseAtDrawFraction(BOW_MIN_DRAW_FRACTION - 0.01)).toBeFalse();
    expect(
      computeArrowShot(HUNTING_BOW, BOW_MIN_DRAW_FRACTION - 0.01, NEUTRAL_ARCHERY_MODIFIERS),
    ).toBeNull();
    expect(
      computeArrowShot(HUNTING_BOW, BOW_MIN_DRAW_FRACTION, NEUTRAL_ARCHERY_MODIFIERS),
    ).not.toBeNull();
  });

  test("a full draw hits for the bow's damage at the bow's speed", () => {
    const shot = computeArrowShot(HUNTING_BOW, 1, NEUTRAL_ARCHERY_MODIFIERS)!;
    expect(shot.full_draw).toBeTrue();
    expect(shot.damage).toBe(HUNTING_BOW.damage);
    expect(shot.speed).toBe(HUNTING_BOW.arrow_speed);
    expect(shot.gravity).toBe(ARROW_GRAVITY);
    expect(shot.arrow_count).toBe(1);
  });

  test("a half draw hits half as hard and flies slower", () => {
    const shot = computeArrowShot(HUNTING_BOW, 0.5, NEUTRAL_ARCHERY_MODIFIERS)!;
    expect(shot.full_draw).toBeFalse();
    expect(shot.damage).toBeCloseTo(HUNTING_BOW.damage / 2);
    expect(shot.speed).toBeCloseTo(
      HUNTING_BOW.arrow_speed *
        (BOW_MIN_ARROW_SPEED_FRACTION + (1 - BOW_MIN_ARROW_SPEED_FRACTION) * 0.5),
    );
  });

  test("volley offsets fan out alternately from the aim", () => {
    expect(getVolleyYawOffsets(1)).toEqual([0]);
    expect(getVolleyYawOffsets(3)).toEqual([0, -VOLLEY_SPREAD_RADIANS, VOLLEY_SPREAD_RADIANS]);
    expect(getVolleyYawOffsets(5, 1)).toEqual([0, -1, 1, -2, 2]);
  });
});

describe("Archery modifiers from skills", () => {
  const maxed = {
    archery: {
      experience: getExperienceForSkillLevel(15),
      ranks: {
        steady_draw: 3,
        honed_arrowheads: 3,
        far_shot: 2,
        fletchers_thrift: 2,
        deadeye: 2,
        sharpshooter: 2,
        volley: 1,
      },
    },
  };

  test("no skills are neutral", () => {
    expect(resolveArcheryModifiers(undefined)).toEqual({ ...NEUTRAL_ARCHERY_MODIFIERS });
    expect(resolveArcheryModifiers({})).toEqual({ ...NEUTRAL_ARCHERY_MODIFIERS });
  });

  test("the maxed tree quickens, strengthens, flattens and multiplies the shot", () => {
    const modifiers = resolveArcheryModifiers(maxed);
    expect(modifiers.draw_time_multiplier).toBeCloseTo(0.7);
    expect(modifiers.draw_time_multiplier).toBeGreaterThanOrEqual(MIN_BOW_DRAW_TIME_MULTIPLIER);
    expect(modifiers.damage_multiplier).toBeCloseTo(1.3);
    expect(modifiers.full_draw_damage_multiplier).toBeCloseTo(1.4);
    expect(modifiers.speed_multiplier).toBeCloseTo(1.3);
    expect(modifiers.gravity_multiplier).toBeCloseTo(0.5);
    expect(modifiers.arrow_save_chance).toBeCloseTo(0.4);
    expect(modifiers.volley_arrows).toBe(2);

    expect(getBowDrawSeconds(HUNTING_BOW, modifiers)).toBeCloseTo(HUNTING_BOW.draw_seconds * 0.7);
    const full = computeArrowShot(HUNTING_BOW, 1, modifiers)!;
    expect(full.damage).toBeCloseTo(HUNTING_BOW.damage * 1.3 * 1.4);
    expect(full.arrow_count).toBe(3);
    expect(full.gravity).toBeCloseTo(ARROW_GRAVITY * 0.5);
    // Deadeye and Volley are for full draws only
    const partial = computeArrowShot(HUNTING_BOW, 0.9, modifiers)!;
    expect(partial.damage).toBeCloseTo(HUNTING_BOW.damage * 0.9 * 1.3);
    expect(partial.arrow_count).toBe(1);
  });
});

describe("Ammo", () => {
  test("a shot takes the first arrows in slot order", () => {
    const slots = createEmptyInventorySlots();
    expect(findAmmoSlot(slots, "arrow")).toBe(-1);
    slots[14] = createInventoryItem("arrow", 1, 5);
    slots[6] = createInventoryItem("arrow", 1, 2);
    slots[2] = createInventoryItem("dirt_block", 1, 2);
    expect(findAmmoSlot(slots, "arrow")).toBe(6);
  });
});

describe("Projectile flight", () => {
  test("without gravity it is a straight line", () => {
    expect(getProjectilePositionAt([1, 2, 3], [4, 5, 6], 0, 2)).toEqual([9, 12, 15]);
  });

  test("gravity bends the flight down and slows the climb", () => {
    const at = getProjectilePositionAt([0, 0, 0], [10, 10, 0], 10, 1);
    expect(at).toEqual([10, 5, 0]);
    expect(getProjectileVelocityAt([10, 10, 0], 10, 1)).toEqual([10, 0, 0]);
  });

  test("stepping tick by tick lands exactly where the extrapolation says", () => {
    let position: [number, number, number] = [0, 5, 0];
    let velocity: [number, number, number] = [0, 12, 30];
    const dt = 1 / 40;
    for (let tick = 0; tick < 40; tick++) {
      const step = stepProjectileFlight(position, velocity, ARROW_GRAVITY, dt);
      position = step.position;
      velocity = step.velocity;
    }
    const expected = getProjectilePositionAt([0, 5, 0], [0, 12, 30], ARROW_GRAVITY, 1);
    for (let axis = 0; axis < 3; axis++) {
      expect(position[axis]!).toBeCloseTo(expected[axis]!, 9);
    }
  });
});
