import { describe, expect, test } from "bun:test";
import { getStaminaBarFill, getStaminaBarReadout } from "./stamina-bar";

describe("getStaminaBarFill", () => {
  test("full stamina fills the whole bar in bright yellow", () => {
    const fill = getStaminaBarFill(100, 100, false);
    expect(fill.fraction).toBe(1);
    expect(fill.colorClassName).toBe("bg-yellow-300");
  });

  test("fraction tracks the stamina ratio against the player's own pool", () => {
    expect(getStaminaBarFill(50, 100, false).fraction).toBe(0.5);
    expect(getStaminaBarFill(50, 200, false).fraction).toBe(0.25);
  });

  test("an exhausted player's bar is dimmed", () => {
    expect(getStaminaBarFill(10, 100, true).colorClassName).toBe("bg-yellow-800");
    expect(getStaminaBarFill(10, 100, false).colorClassName).toBe("bg-yellow-300");
  });

  test("clamps out-of-range values", () => {
    expect(getStaminaBarFill(-5, 100, false).fraction).toBe(0);
    expect(getStaminaBarFill(150, 100, false).fraction).toBe(1);
  });

  test("a zero maximum fills nothing instead of dividing by zero", () => {
    expect(getStaminaBarFill(10, 0, false).fraction).toBe(0);
  });
});

describe("getStaminaBarReadout", () => {
  test("rounds the fill to whole percent, so a draining sprint changes it a few times a second", () => {
    expect(getStaminaBarReadout(37.26, 100, false).width_percent).toBe(37);
    // A tick of sprinting (10 stamina a second, 40 ticks) leaves it alone
    expect(getStaminaBarReadout(37.01, 100, false)).toEqual(getStaminaBarReadout(37.26, 100, false));
  });

  test("labels the reading, noting exhaustion", () => {
    expect(getStaminaBarReadout(12.4, 100, true)).toEqual({
      width_percent: 12,
      label: "12 / 100",
      valuetext: "12 / 100, exhausted",
    });
  });
});
