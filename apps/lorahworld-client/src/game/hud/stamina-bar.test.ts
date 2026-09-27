import { describe, expect, test } from "bun:test";
import { getStaminaBarFill } from "./stamina-bar";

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
