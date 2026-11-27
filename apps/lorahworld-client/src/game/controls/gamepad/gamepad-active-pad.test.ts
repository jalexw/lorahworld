import { describe, expect, test } from "bun:test";
import { hasDeliberateInput, pickActiveGamepad } from "./gamepad-active-pad";
import { isTriggerHeld } from "./gamepad-triggers";
import { fakeGamepad, fakeSnapshot } from "./fake-gamepad";

describe("hasDeliberateInput", () => {
  test("a resting pad, drift and all, is not in use", () => {
    expect(hasDeliberateInput(fakeSnapshot())).toBeFalse();
    expect(hasDeliberateInput(fakeSnapshot({ axes: [0.08, -0.05, 0.1, 0.02], rightTrigger: 0.1 }))).toBeFalse();
  });

  test("a button, a pushed stick or a pulled trigger is", () => {
    expect(hasDeliberateInput(fakeSnapshot({ held: ["north"] }))).toBeTrue();
    expect(hasDeliberateInput(fakeSnapshot({ axes: [0, -0.9, 0, 0] }))).toBeTrue();
    expect(hasDeliberateInput(fakeSnapshot({ axes: [0, 0, 0.5, 0] }))).toBeTrue();
    expect(hasDeliberateInput(fakeSnapshot({ leftTrigger: 0.8 }))).toBeTrue();
  });
});

describe("pickActiveGamepad", () => {
  const idleA = fakeGamepad({ index: 0 });
  const idleB = fakeGamepad({ index: 1 });
  const busyB = fakeGamepad({ index: 1, held: ["south"] });

  test("none without a standard-mapped, connected pad", () => {
    expect(pickActiveGamepad([], null)).toBeNull();
    expect(pickActiveGamepad([null, fakeGamepad({ mapping: "" })], null)).toBeNull();
  });

  test("the first pad connected, before any is used", () => {
    expect(pickActiveGamepad([null, idleB, idleA], null)?.pad.index).toBe(1);
  });

  test("keeps the pad in use while nothing else is touched", () => {
    expect(pickActiveGamepad([idleA, idleB], 1)?.pad.index).toBe(1);
  });

  test("another pad picked up takes over from an idle one", () => {
    expect(pickActiveGamepad([idleA, busyB], 0)?.pad.index).toBe(1);
  });

  test("a pad in use is not interrupted by another pressed at once", () => {
    const busyA = fakeGamepad({ index: 0, axes: [0, -1, 0, 0] });
    expect(pickActiveGamepad([busyA, busyB], 0)?.pad.index).toBe(0);
  });

  test("hands back the chosen pad's snapshot", () => {
    expect([...(pickActiveGamepad([busyB], null)?.snapshot.held ?? [])]).toEqual(["south"]);
  });
});

describe("isTriggerHeld", () => {
  test("presses at half travel and lets go only well below it", () => {
    expect(isTriggerHeld(0.45, false)).toBeFalse();
    expect(isTriggerHeld(0.5, false)).toBeTrue();
    expect(isTriggerHeld(0.4, true)).toBeTrue();
    expect(isTriggerHeld(0.3, true)).toBeFalse();
  });
});
