import { describe, expect, test } from "bun:test";
import { itemTypeIds } from "@lorahworld/common/Inventory";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import {
  HELD_ITEM_CARRY_POSE_EASE_SECONDS,
  NEUTRAL_HELD_ITEM_CARRY_POSE,
  easeHeldItemCarryPose,
  getCarriedArmRotations,
  getHeldItemCarryPoseTarget,
} from "./heldItemCarryPose";
import {
  DEFAULT_HELD_ITEM_GRIP,
  getHeldItemForwardTiltRadians,
  getHeldItemGrip,
} from "./HeldItemGrip";

const ALL_ITEM_TYPE_IDS: readonly ItemTypeId[] = itemTypeIds;

describe("getHeldItemGrip", () => {
  test("every item type has a finite grip within a quarter turn", () => {
    for (const id of ALL_ITEM_TYPE_IDS) {
      const grip = getHeldItemGrip(id);
      for (const angle of [
        grip.forward_tilt_radians,
        grip.shoulder_raise_radians,
        grip.elbow_bend_radians,
      ]) {
        expect(Number.isFinite(angle)).toBe(true);
        expect(angle).toBeGreaterThanOrEqual(0);
        expect(angle).toBeLessThanOrEqual(Math.PI / 2);
      }
      expect(grip.arm_swing_damping).toBeGreaterThanOrEqual(0);
      expect(grip.arm_swing_damping).toBeLessThanOrEqual(1);
      expect(getHeldItemForwardTiltRadians(id)).toBe(grip.forward_tilt_radians);
    }
  });

  test("block items fall back to the default grip with the arm hanging", () => {
    expect(getHeldItemGrip("dirt_block")).toBe(DEFAULT_HELD_ITEM_GRIP);
    expect(DEFAULT_HELD_ITEM_GRIP.shoulder_raise_radians).toBe(0);
    expect(DEFAULT_HELD_ITEM_GRIP.elbow_bend_radians).toBe(0);
  });

  test("the staves and the melee tools are carried with the arm out", () => {
    for (const id of [
      "fire_staff",
      "water_staff",
      "wind_staff",
      "earth_staff",
      "healing_staff",
      "stone_axe",
      "tree_stick",
      "iron_sword",
      "iron_battleaxe",
    ] as const) {
      expect(getHeldItemGrip(id).shoulder_raise_radians).toBeGreaterThan(0);
    }
  });

  test("swapping staves, stick for axe, or sword for battleaxe does not move the arm", () => {
    const fire = getHeldItemGrip("fire_staff");
    for (const id of [
      "water_staff",
      "wind_staff",
      "earth_staff",
      "healing_staff",
    ] as const) {
      const staff = getHeldItemGrip(id);
      expect(staff.shoulder_raise_radians).toBe(fire.shoulder_raise_radians);
      expect(staff.elbow_bend_radians).toBe(fire.elbow_bend_radians);
    }
    const stick = getHeldItemGrip("tree_stick");
    const axe = getHeldItemGrip("stone_axe");
    expect(axe.shoulder_raise_radians).toBe(stick.shoulder_raise_radians);
    expect(axe.elbow_bend_radians).toBe(stick.elbow_bend_radians);
    const sword = getHeldItemGrip("iron_sword");
    const battleaxe = getHeldItemGrip("iron_battleaxe");
    expect(battleaxe.shoulder_raise_radians).toBe(sword.shoulder_raise_radians);
    expect(battleaxe.elbow_bend_radians).toBe(sword.elbow_bend_radians);
  });

  test("the weapons are held at the ready, higher than a tool, and steady", () => {
    const sword = getHeldItemGrip("iron_sword");
    const stick = getHeldItemGrip("tree_stick");
    expect(sword.elbow_bend_radians).toBeGreaterThan(stick.elbow_bend_radians);
    for (const id of ["iron_sword", "iron_battleaxe", "tree_stick", "fire_staff"] as const) {
      expect(getHeldItemGrip(id).arm_swing_damping).toBeGreaterThan(0.5);
    }
    expect(DEFAULT_HELD_ITEM_GRIP.arm_swing_damping).toBe(0);
  });
});

describe("getHeldItemCarryPoseTarget", () => {
  test("an empty hand is the neutral pose", () => {
    expect(getHeldItemCarryPoseTarget(null, 1)).toEqual(
      NEUTRAL_HELD_ITEM_CARRY_POSE,
    );
  });

  test("raises the arm forward and rotates the item back by the same amount", () => {
    const grip = getHeldItemGrip("fire_staff");
    const pose = getHeldItemCarryPoseTarget("fire_staff", 1);
    // Negative X swings a hanging limb forward (clip sign convention)
    expect(pose.shoulderRotationX).toBeCloseTo(
      -grip.shoulder_raise_radians,
      10,
    );
    expect(pose.elbowRotationX).toBeCloseTo(-grip.elbow_bend_radians, 10);
    // So the item keeps its configured tilt in the world
    expect(
      pose.shoulderRotationX + pose.elbowRotationX + pose.itemRotationX,
    ).toBeCloseTo(0, 10);
  });

  test("the carry weight scales the pose and is clamped to [0, 1]", () => {
    const full = getHeldItemCarryPoseTarget("fire_staff", 1);
    const half = getHeldItemCarryPoseTarget("fire_staff", 0.5);
    expect(half.shoulderRotationX).toBeCloseTo(full.shoulderRotationX / 2, 10);
    expect(half.elbowRotationX).toBeCloseTo(full.elbowRotationX / 2, 10);
    expect(half.itemRotationX).toBeCloseTo(full.itemRotationX / 2, 10);
    expect(half.swingDamping).toBeCloseTo(full.swingDamping / 2, 10);
    expect(getHeldItemCarryPoseTarget("fire_staff", 0)).toEqual(
      NEUTRAL_HELD_ITEM_CARRY_POSE,
    );
    expect(getHeldItemCarryPoseTarget("fire_staff", -3)).toEqual(
      NEUTRAL_HELD_ITEM_CARRY_POSE,
    );
    expect(getHeldItemCarryPoseTarget("fire_staff", 7)).toEqual(full);
  });
});

describe("getCarriedArmRotations", () => {
  test("takes back the grip's share of the clip's swing, and only the carry at the hand", () => {
    const pose = getHeldItemCarryPoseTarget("iron_sword", 1);
    const rotations = getCarriedArmRotations(pose, -0.8, -1.45);
    // The arm ends up at the carry plus what is left of the swing
    expect(rotations.shoulderX + -0.8).toBeCloseTo(
      pose.shoulderRotationX + (1 - pose.swingDamping) * -0.8,
      10,
    );
    expect(rotations.elbowX + -1.45).toBeCloseTo(
      pose.elbowRotationX + (1 - pose.swingDamping) * -1.45,
      10,
    );
    expect(rotations.itemX).toBe(pose.itemRotationX);
  });

  test("an item held without damping leaves the swing alone", () => {
    const pose = getHeldItemCarryPoseTarget("dirt_block", 1);
    expect(getCarriedArmRotations(pose, -0.8, -1.45)).toEqual({
      shoulderX: pose.shoulderRotationX,
      elbowX: pose.elbowRotationX,
      itemX: pose.itemRotationX,
    });
  });
});

describe("easeHeldItemCarryPose", () => {
  const target = getHeldItemCarryPoseTarget("fire_staff", 1);

  test("moves toward the target without overshooting", () => {
    const step = easeHeldItemCarryPose(
      NEUTRAL_HELD_ITEM_CARRY_POSE,
      target,
      HELD_ITEM_CARRY_POSE_EASE_SECONDS / 4,
    );
    expect(step.shoulderRotationX).toBeLessThan(0);
    expect(step.shoulderRotationX).toBeGreaterThan(target.shoulderRotationX);
    expect(step.itemRotationX).toBeGreaterThan(0);
    expect(step.itemRotationX).toBeLessThan(target.itemRotationX);
  });

  test("covers about 63% of the distance in one time constant", () => {
    const step = easeHeldItemCarryPose(
      NEUTRAL_HELD_ITEM_CARRY_POSE,
      target,
      HELD_ITEM_CARRY_POSE_EASE_SECONDS,
    );
    expect(step.shoulderRotationX / target.shoulderRotationX).toBeCloseTo(
      1 - Math.exp(-1),
      6,
    );
  });

  test("settles exactly on the target", () => {
    let pose = NEUTRAL_HELD_ITEM_CARRY_POSE;
    for (let i = 0; i < 120; i++) {
      pose = easeHeldItemCarryPose(pose, target, 1 / 60);
    }
    expect(pose).toEqual(target);
  });

  test("a zero-length frame leaves the pose untouched", () => {
    expect(
      easeHeldItemCarryPose(NEUTRAL_HELD_ITEM_CARRY_POSE, target, 0),
    ).toEqual(NEUTRAL_HELD_ITEM_CARRY_POSE);
  });
});
