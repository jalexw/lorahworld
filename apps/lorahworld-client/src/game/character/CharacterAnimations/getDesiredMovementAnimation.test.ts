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
});
