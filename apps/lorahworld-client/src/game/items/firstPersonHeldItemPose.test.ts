import { describe, expect, test } from "bun:test";
import {
  getFirstPersonActionKind,
  getFirstPersonHeldItemPose,
  type FirstPersonHeldItemPose,
} from "./firstPersonHeldItemPose";

function restPose(handedness: "left" | "right"): FirstPersonHeldItemPose {
  return getFirstPersonHeldItemPose({ handedness });
}

/** Component-wise comparison tolerant of float rounding (sin(π) ≈ 1e-16). */
function expectPoseCloseTo(
  actual: FirstPersonHeldItemPose,
  expected: FirstPersonHeldItemPose,
): void {
  for (let axis = 0; axis < 3; axis++) {
    expect(actual.position[axis]).toBeCloseTo(expected.position[axis]!, 10);
    expect(actual.rotation[axis]).toBeCloseTo(expected.rotation[axis]!, 10);
  }
}

describe("getFirstPersonActionKind", () => {
  test("maps the combat clips onto view model animations", () => {
    expect(getFirstPersonActionKind("attacking")).toBe("swing");
    expect(getFirstPersonActionKind("casting")).toBe("cast");
    expect(getFirstPersonActionKind("bow_release")).toBe("loose");
  });

  test("movement clips drive no view model action", () => {
    expect(getFirstPersonActionKind("walking")).toBeNull();
    expect(getFirstPersonActionKind("idle")).toBeNull();
  });
});

describe("getFirstPersonHeldItemPose", () => {
  test("rest pose sits in the lower corner on the equipped side", () => {
    const right = restPose("right");
    expect(right.position[0]).toBeGreaterThan(0); // screen-right
    expect(right.position[1]).toBeLessThan(0); // below eye level
    expect(right.position[2]).toBeLessThan(0); // in front of the camera

    const left = restPose("left");
    expect(left.position[0]).toBeLessThan(0); // screen-left
  });

  test("the left hand is an exact mirror of the right", () => {
    const right = restPose("right");
    const left = restPose("left");
    // Screen-x flips; height and depth are shared
    expect(left.position[0]).toBeCloseTo(-right.position[0]);
    expect(left.position[1]).toBeCloseTo(right.position[1]);
    expect(left.position[2]).toBeCloseTo(right.position[2]);
    // Yaw and roll flip; pitch is symmetric
    expect(left.rotation[0]).toBeCloseTo(right.rotation[0]);
    expect(left.rotation[1]).toBeCloseTo(-right.rotation[1]);
    expect(left.rotation[2]).toBeCloseTo(-right.rotation[2]);
  });

  test("actions start from and return to the rest pose", () => {
    const rest = restPose("right");
    for (const kind of ["swing", "cast", "loose"] as const) {
      for (const progress of [0, 1]) {
        const pose = getFirstPersonHeldItemPose({
          handedness: "right",
          action: { kind, progress },
        });
        expectPoseCloseTo(pose, rest);
      }
    }
  });

  test("mid-swing chops forward, down and across", () => {
    const rest = restPose("right");
    const swing = getFirstPersonHeldItemPose({
      handedness: "right",
      action: { kind: "swing", progress: 0.5 },
    });
    expect(swing.position[2]).toBeLessThan(rest.position[2]); // forward
    expect(swing.position[1]).toBeLessThan(rest.position[1]); // down
    expect(swing.rotation[0]).toBeLessThan(rest.rotation[0]); // chop
  });

  test("mid-cast pushes the item toward the crosshair", () => {
    const rest = restPose("right");
    const cast = getFirstPersonHeldItemPose({
      handedness: "right",
      action: { kind: "cast", progress: 0.5 },
    });
    expect(cast.position[2]).toBeLessThan(rest.position[2]); // forward
    expect(cast.position[1]).toBeGreaterThan(rest.position[1]); // rises
    expect(cast.rotation[0]).toBeLessThan(rest.rotation[0]); // levels at target
  });

  test("the swing's cross-body sweep mirrors with handedness", () => {
    const restRight = restPose("right");
    const restLeft = restPose("left");
    const swingRight = getFirstPersonHeldItemPose({
      handedness: "right",
      action: { kind: "swing", progress: 0.5 },
    });
    const swingLeft = getFirstPersonHeldItemPose({
      handedness: "left",
      action: { kind: "swing", progress: 0.5 },
    });
    const sweepRight = swingRight.rotation[1] - restRight.rotation[1];
    const sweepLeft = swingLeft.rotation[1] - restLeft.rotation[1];
    expect(sweepLeft).toBeCloseTo(-sweepRight);
    const acrossRight = swingRight.position[0] - restRight.position[0];
    const acrossLeft = swingLeft.position[0] - restLeft.position[0];
    expect(acrossLeft).toBeCloseTo(-acrossRight);
  });

  test("progress outside [0, 1] clamps to the rest pose", () => {
    const rest = restPose("right");
    for (const progress of [-0.5, 1.5]) {
      const pose = getFirstPersonHeldItemPose({
        handedness: "right",
        action: { kind: "swing", progress },
      });
      expectPoseCloseTo(pose, rest);
    }
  });

  test("an equip swap starts from and returns to the rest pose", () => {
    const rest = restPose("right");
    for (const progress of [0, 1, -0.5, 1.5]) {
      const pose = getFirstPersonHeldItemPose({
        handedness: "right",
        equip: { progress },
      });
      expectPoseCloseTo(pose, rest);
    }
  });

  test("mid-equip the hand dips toward the pocket, deepest at the handoff", () => {
    const rest = restPose("right");
    const early = getFirstPersonHeldItemPose({
      handedness: "right",
      equip: { progress: 0.2 },
    });
    const handoff = getFirstPersonHeldItemPose({
      handedness: "right",
      equip: { progress: 0.5 },
    });
    expect(early.position[1]).toBeLessThan(rest.position[1]); // down
    expect(handoff.position[1]).toBeLessThan(early.position[1]); // deeper
    expect(handoff.rotation[0]).toBeGreaterThan(rest.rotation[0]); // tips back
    // The dip is straight down: no drift across the screen or in depth
    expect(handoff.position[0]).toBeCloseTo(rest.position[0]);
    expect(handoff.position[2]).toBeCloseTo(rest.position[2]);
  });

  test("the equip dip is the same for either hand", () => {
    const dipOf = (handedness: "left" | "right"): number =>
      restPose(handedness).position[1] -
      getFirstPersonHeldItemPose({ handedness, equip: { progress: 0.5 } })
        .position[1];
    expect(dipOf("left")).toBeCloseTo(dipOf("right"));
  });

  test("bobbing sways the pose and grows with intensity", () => {
    const rest = restPose("right");
    // A phase where both sway axes are non-zero
    const phase = Math.PI / 3;
    const still = getFirstPersonHeldItemPose({
      handedness: "right",
      bob: { phase, intensity: 0 },
    });
    const running = getFirstPersonHeldItemPose({
      handedness: "right",
      bob: { phase, intensity: 1 },
    });
    expect(still.position[1]).not.toBe(rest.position[1]);
    expect(Math.abs(running.position[1] - rest.position[1])).toBeGreaterThan(
      Math.abs(still.position[1] - rest.position[1]),
    );
  });

  test("a bow in the aim comes in from the corner toward the crosshair", () => {
    const rest = restPose("right");
    const aimed = getFirstPersonHeldItemPose({ handedness: "right", bow: { aim: 1 } });
    expect(Math.abs(aimed.position[0])).toBeLessThan(Math.abs(rest.position[0]));
    expect(aimed.position[1]).toBeGreaterThan(rest.position[1]);
    expect(aimed.position[2]).toBeLessThan(rest.position[2]);
    // Mirrored for the left hand, and nothing moves with the bow down
    const leftAimed = getFirstPersonHeldItemPose({ handedness: "left", bow: { aim: 1 } });
    expect(leftAimed.position[0]).toBeCloseTo(-aimed.position[0]);
    expect(leftAimed.rotation[2]).toBeCloseTo(-aimed.rotation[2]);
    expectPoseCloseTo(
      getFirstPersonHeldItemPose({ handedness: "right", bow: { aim: 0 } }),
      rest,
    );
  });

  test("the loose kicks the aimed bow forward and down", () => {
    const aimed = getFirstPersonHeldItemPose({ handedness: "right", bow: { aim: 1 } });
    const kicked = getFirstPersonHeldItemPose({
      handedness: "right",
      bow: { aim: 1 },
      action: { kind: "loose", progress: 0.5 },
    });
    expect(kicked.position[2]).toBeLessThan(aimed.position[2]);
    expect(kicked.position[1]).toBeLessThan(aimed.position[1]);
  });
});
