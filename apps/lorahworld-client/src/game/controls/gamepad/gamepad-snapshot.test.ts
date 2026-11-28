import { describe, expect, test } from "bun:test";
import {
  GAMEPAD_BUTTONS,
  hasStandardMapping,
  pressedButtons,
  readGamepadSnapshot,
  stickVector,
} from "./gamepad-snapshot";
import { fakeGamepad } from "./fake-gamepad";

describe("readGamepadSnapshot", () => {
  test("names the standard mapping's 17 buttons in index order", () => {
    expect(GAMEPAD_BUTTONS).toHaveLength(17);
    expect(GAMEPAD_BUTTONS[0]).toBe("south");
    expect(GAMEPAD_BUTTONS[7]).toBe("rightTrigger");
    expect(GAMEPAD_BUTTONS[9]).toBe("start");
    expect(GAMEPAD_BUTTONS[15]).toBe("dpadRight");
  });

  test("reads the held buttons, the sticks with y forward and the triggers' travel", () => {
    const snapshot = readGamepadSnapshot(
      fakeGamepad({ held: ["south", "dpadLeft"], axes: [0.5, -1, -0.25, 0.75], rightTrigger: 0.4 }),
    );
    expect([...snapshot.held]).toEqual(["south", "dpadLeft"]);
    expect(snapshot.leftStick).toEqual({ x: 0.5 / Math.hypot(0.5, 1), y: 1 / Math.hypot(0.5, 1) });
    expect(snapshot.rightStick).toEqual({ x: -0.25, y: -0.75 });
    expect(snapshot.rightTrigger).toBe(0.4);
    expect(snapshot.leftTrigger).toBe(0);
  });

  test("a pad reporting too few axes or buttons reads as resting", () => {
    const snapshot = readGamepadSnapshot({
      id: "odd",
      index: 0,
      connected: true,
      mapping: "standard",
      axes: [],
      buttons: [],
    });
    expect(snapshot.leftStick).toEqual({ x: 0, y: 0 });
    expect(snapshot.rightTrigger).toBe(0);
    expect(snapshot.held.size).toBe(0);
  });
});

describe("stickVector", () => {
  test("flips the API's y so up the stick is forward, never as -0", () => {
    expect(stickVector(0, -0.5)).toEqual({ x: 0, y: 0.5 });
    expect(Object.is(stickVector(0, 0).y, 0)).toBeTrue();
  });

  test("draws a square gate's corner back onto the unit circle", () => {
    const corner = stickVector(1, 1);
    expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1);
    expect(corner.x).toBeCloseTo(Math.SQRT1_2);
    expect(corner.y).toBeCloseTo(-Math.SQRT1_2);
  });

  test("ignores missing or broken axes", () => {
    expect(stickVector(undefined, Number.NaN)).toEqual({ x: 0, y: 0 });
  });
});

describe("hasStandardMapping", () => {
  test("only a connected pad with the standard layout is read", () => {
    expect(hasStandardMapping(fakeGamepad())).toBeTrue();
    expect(hasStandardMapping(fakeGamepad({ mapping: "" }))).toBeFalse();
    expect(hasStandardMapping(fakeGamepad({ connected: false }))).toBeFalse();
  });
});

describe("pressedButtons", () => {
  test("is the buttons held now and not before, in button order", () => {
    expect(pressedButtons(new Set(["south"]), new Set(["north", "south", "east"]))).toEqual([
      "east",
      "north",
    ]);
    expect(pressedButtons(new Set(["south"]), new Set())).toEqual([]);
  });
});
