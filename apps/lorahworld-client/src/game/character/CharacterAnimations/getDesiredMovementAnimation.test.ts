import { describe, expect, test } from "bun:test";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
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

  test("jogs at the normal movement speed", () => {
    // Moving normally (no sprint) settles at WALK_SPEED, which is a jog
    expect(getDesiredMovementAnimation([0, 0, -WALK_SPEED])).toBe("running");
    expect(
      getDesiredMovementAnimation([WALK_SPEED, 0, 0], null, false, false),
    ).toBe("running");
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
    expect(getDesiredMovementAnimation([3.6, 0, 0], "running")).toBe("running");
    expect(getDesiredMovementAnimation([3.6, 0, 0], "walking")).toBe("walking");
  });

  test("eases a sprinter who lets go of Shift into the jog, not the walk", () => {
    expect(getDesiredMovementAnimation([3.6, 0, 0], "sprinting")).toBe(
      "running",
    );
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
    test("sprints whenever a sprinting player is moving, whatever their speed", () => {
      // The first steps of a sprint and a slow Speed stat sit below the run
      // threshold; the sprint flag reads as sprinting regardless (the clip's
      // playback rate follows the speed instead)
      expect(getDesiredMovementAnimation([1.5, 0, 0], null, false, true)).toBe(
        "sprinting",
      );
      expect(
        getDesiredMovementAnimation(
          [0, 0, -WALK_SPEED * SPRINT_SPEED_MULTIPLIER],
          "running",
          false,
          true,
        ),
      ).toBe("sprinting");
    });

    test("idles when a sprinting player is held still (say, by a wall)", () => {
      expect(getDesiredMovementAnimation([0, 0, 0], null, false, true)).toBe(
        "idle",
      );
    });

    test("jogs at sprint speed without the sprint flag", () => {
      // A Speed stat boost, or a remote player whose flag has not arrived
      expect(
        getDesiredMovementAnimation(
          [0, 0, -WALK_SPEED * SPRINT_SPEED_MULTIPLIER],
          null,
          false,
          false,
        ),
      ).toBe("running");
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

  describe("swimming", () => {
    test("treads water afloat, whatever the crouch", () => {
      expect(getDesiredMovementAnimation(null, null, false, false, true)).toBe("treading_water");
      expect(getDesiredMovementAnimation([0, 0, 0], null, false, false, true)).toBe("treading_water");
      expect(getDesiredMovementAnimation([0.2, 0.05, 0], null, true, false, true)).toBe("treading_water");
    });

    test("strokes along — the crawl when sprinting — and never jumps", () => {
      expect(getDesiredMovementAnimation([3.9, 0, 0], null, false, false, true)).toBe("swimming");
      expect(getDesiredMovementAnimation([6, 0, 0], null, false, true, true)).toBe("swimming_fast");
      // Rising or diving fast reads as swimming, not a jump or a fall
      expect(getDesiredMovementAnimation([0, 4, 0], null, false, false, true)).toBe("swimming");
      expect(getDesiredMovementAnimation([0, -3.5, 0], null, true, false, true)).toBe("swimming");
    });
  });
});
