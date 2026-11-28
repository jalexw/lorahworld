import { describe, expect, test } from "bun:test";
import { formatGamepadLegend, gamepadLegend } from "./gamepad-legend";
import { GAMEPAD_HELD_BINDINGS, gamepadPressBindings } from "./gamepad-bindings";
import { GAMEPAD_FAMILIES, gamepadButtonLabel } from "./gamepad-family";
import type { GamepadButtonName } from "./gamepad-snapshot";

describe("gamepadLegend", () => {
  test("names every bound button once, in the pad's own names", () => {
    for (const family of GAMEPAD_FAMILIES) {
      for (const editsMap of [false, true]) {
        const keys: string[] = gamepadLegend(family, editsMap).flatMap((entry) => entry.keys.split(" / "));
        const bound = [
          ...Object.values(GAMEPAD_HELD_BINDINGS),
          ...(Object.keys(gamepadPressBindings(editsMap)) as GamepadButtonName[]),
        ].map((button) => gamepadButtonLabel(family, button));
        for (const label of bound) {
          expect(keys.filter((key) => key === label)).toHaveLength(1);
        }
      }
    }
  });

  test("leads with the sticks and the hands, and pairs the bumpers", () => {
    const legend = gamepadLegend("playstation", false);
    expect(legend.slice(0, 3)).toEqual([
      { keys: "Left stick", text: "walk" },
      { keys: "Right stick", text: "look" },
      { keys: "R2", text: "attack / mine" },
    ]);
    expect(legend).toContainEqual({ keys: "L1 / R1", text: "hotbar" });
    expect(legend).toContainEqual({ keys: "Triangle", text: "inventory" });
  });

  test("a map editor's legend has its tools instead", () => {
    const legend = gamepadLegend("xbox", true);
    expect(legend).toContainEqual({ keys: "Y", text: "palette" });
    expect(legend).toContainEqual({ keys: "LB / RB", text: "tool" });
    expect(legend).not.toContainEqual({ keys: "Y", text: "inventory" });
  });
});

describe("formatGamepadLegend", () => {
  test("reads as one line like the mouse's hint", () => {
    expect(
      formatGamepadLegend([
        { keys: "A", text: "jump" },
        { keys: "LB / RB", text: "hotbar" },
      ]),
    ).toBe("A jump · LB / RB hotbar");
  });
});
