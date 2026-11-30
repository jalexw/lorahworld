import { describe, expect, test } from "bun:test";
import { BLOCK_SHAPES } from "@lorahworld/common/Blocks";
import {
  HELD_BED_LIFT,
  HELD_BED_SIZE,
  HELD_BED_YAW,
  HELD_BLOCK_LIFT,
  HELD_BLOCK_SIZE,
  HELD_ORNAMENT_SIZE,
  heldBlockLift,
  heldBlockScale,
  heldBlockYaw,
} from "./held-block-dimensions";

describe("held block dimensions", () => {
  test("a bed is carried a little smaller than a block, side-on and resting on the fist", () => {
    expect(heldBlockScale("bed")).toBe(HELD_BED_SIZE);
    expect(HELD_BED_SIZE).toBeLessThan(HELD_BLOCK_SIZE);
    // Its side (blanket, pillow) to the camera: most of a quarter turn
    expect(heldBlockYaw("bed")).toBe(HELD_BED_YAW);
    expect(Math.abs(HELD_BED_YAW)).toBeGreaterThan(Math.PI / 4);
    expect(Math.abs(HELD_BED_YAW)).toBeLessThan((3 * Math.PI) / 4);
    // Lifted clear of the fist, which hid its low mattress at the miniature's lift
    expect(heldBlockLift("bed")).toBe(HELD_BED_LIFT);
    expect(HELD_BED_LIFT).toBeGreaterThan(HELD_BLOCK_LIFT);
  });

  test("every other shape is held as it always was", () => {
    for (const shape of BLOCK_SHAPES.filter((s) => s !== "bed")) {
      expect(heldBlockYaw(shape)).toBe(0);
      expect(heldBlockScale(shape)).toBe(
        shape === "lantern" || shape === "flower_pot" ? HELD_ORNAMENT_SIZE : HELD_BLOCK_SIZE,
      );
      expect(heldBlockLift(shape)).toBe(
        shape === "cube" ? HELD_BLOCK_SIZE / 2 + HELD_BLOCK_LIFT : HELD_BLOCK_LIFT,
      );
    }
  });
});
