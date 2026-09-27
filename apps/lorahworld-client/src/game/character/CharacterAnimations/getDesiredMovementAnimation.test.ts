import { describe, expect, test } from "bun:test";
import { getDesiredMovementAnimation } from "./getDesiredMovementAnimation";

describe("getDesiredMovementAnimation", () => {
  test("idles without a known velocity", () => {
    expect(getDesiredMovementAnimation(null)).toBe("idle");
  });

  test("idles when standing still", () => {
    expect(getDesiredMovementAnimation([0, 0, 0])).toBe("idle");
    expect(getDesiredMovementAnimation([0.05, -0.02, 0.05])).toBe("idle");
  });

  test("walks at a slow horizontal speed", () => {
    expect(getDesiredMovementAnimation([1.5, 0, 0])).toBe("walking");
    expect(getDesiredMovementAnimation([0, 0, -3.0])).toBe("walking");
  });

  test("runs above the run speed threshold", () => {
    expect(getDesiredMovementAnimation([7.5, 0, 0])).toBe("running");
    expect(getDesiredMovementAnimation([0, 0, -7.5])).toBe("running");
    // Diagonal movement combines both axes
    expect(getDesiredMovementAnimation([4.0, 0, 4.0])).toBe("running");
  });

  test("jumping wins over running while airborne", () => {
    expect(getDesiredMovementAnimation([7.5, 8.0, 0])).toBe("jumping");
    expect(getDesiredMovementAnimation([7.5, -4.0, 0])).toBe("jumping");
  });

  test("keeps running just below the threshold once already running", () => {
    // A speed inside the hysteresis band resolves differently depending on
    // what is already playing, so a player hovering at the boundary does not
    // flip-flop between the two clips
    expect(getDesiredMovementAnimation([5.0, 0, 0], "running")).toBe("running");
    expect(getDesiredMovementAnimation([5.0, 0, 0], "walking")).toBe("walking");
  });

  test("drops back to walking once well below the threshold", () => {
    expect(getDesiredMovementAnimation([3.0, 0, 0], "running")).toBe("walking");
  });

  test("stops running when the player comes to rest", () => {
    expect(getDesiredMovementAnimation([0, 0, 0], "running")).toBe("idle");
  });

  describe("crouching", () => {
    test("holds the crouch pose when standing still", () => {
      expect(getDesiredMovementAnimation([0, 0, 0], null, true)).toBe(
        "crouching",
      );
      expect(getDesiredMovementAnimation([0.05, -0.02, 0.05], null, true)).toBe(
        "crouching",
      );
    });

    test("crouch walks while moving", () => {
      expect(getDesiredMovementAnimation([1.5, 0, 0], null, true)).toBe(
        "crouch_walking",
      );
      // Crouching caps the speed below the run threshold, but even a player
      // still carrying standing momentum crouch walks rather than running
      expect(getDesiredMovementAnimation([7.5, 0, 0], "running", true)).toBe(
        "crouch_walking",
      );
    });

    test("crouches when the velocity is unknown", () => {
      expect(getDesiredMovementAnimation(null, null, true)).toBe("crouching");
    });

    test("jumping still wins over crouching while airborne", () => {
      expect(getDesiredMovementAnimation([1.5, 8.0, 0], null, true)).toBe(
        "jumping",
      );
    });

    test("returns to the standing clips once the crouch is released", () => {
      expect(getDesiredMovementAnimation([1.5, 0, 0], "crouch_walking", false))
        .toBe("walking");
      expect(getDesiredMovementAnimation([0, 0, 0], "crouching", false)).toBe(
        "idle",
      );
    });
  });

  describe("sprinting", () => {
    test("runs whenever a sprinting player is moving, whatever their speed", () => {
      // The first steps of a sprint and a slow Speed stat sit below the run
      // threshold; the sprint flag reads as running regardless
      expect(getDesiredMovementAnimation([1.5, 0, 0], null, false, true)).toBe(
        "running",
      );
      expect(getDesiredMovementAnimation([0, 0, -5.6], null, false, true)).toBe(
        "running",
      );
    });

    test("idles when a sprinting player is held still (say, by a wall)", () => {
      expect(getDesiredMovementAnimation([0, 0, 0], null, false, true)).toBe(
        "idle",
      );
    });

    test("walks at walking speed without the sprint flag", () => {
      expect(getDesiredMovementAnimation([0, 0, -4.3], null, false, false)).toBe(
        "walking",
      );
    });

    test("crouching and jumping still win over sprinting", () => {
      expect(getDesiredMovementAnimation([1.5, 0, 0], null, true, true)).toBe(
        "crouch_walking",
      );
      expect(getDesiredMovementAnimation([5.6, 8.0, 0], null, false, true)).toBe(
        "jumping",
      );
    });
  });
});
