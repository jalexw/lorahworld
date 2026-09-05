import { describe, expect, test } from "bun:test";
import { getHealthBarFill } from "./health-bar";

describe("getHealthBarFill", () => {
  test("full health fills the bar green", () => {
    expect(getHealthBarFill(100, 100)).toEqual({
      fraction: 1,
      colorClassName: "bg-green-500",
      regenFraction: 1,
    });
  });

  test("stays green above half health", () => {
    expect(getHealthBarFill(51, 100).colorClassName).toBe("bg-green-500");
  });

  test("turns amber at half health", () => {
    expect(getHealthBarFill(50, 100).colorClassName).toBe("bg-amber-400");
    expect(getHealthBarFill(26, 100).colorClassName).toBe("bg-amber-400");
  });

  test("turns red at a quarter health", () => {
    expect(getHealthBarFill(25, 100).colorClassName).toBe("bg-red-500");
    expect(getHealthBarFill(1, 100).colorClassName).toBe("bg-red-500");
  });

  test("empty at zero health", () => {
    expect(getHealthBarFill(0, 100)).toEqual({
      fraction: 0,
      colorClassName: "bg-red-500",
      regenFraction: 0,
    });
  });

  test("clamps health above the maximum", () => {
    expect(getHealthBarFill(150, 100).fraction).toBe(1);
  });

  test("clamps negative health", () => {
    expect(getHealthBarFill(-10, 100).fraction).toBe(0);
  });

  test("treats a non-positive maximum as empty", () => {
    expect(getHealthBarFill(10, 0).fraction).toBe(0);
    expect(getHealthBarFill(10, -5).fraction).toBe(0);
  });

  test("shows how far food still mending the player will fill the bar", () => {
    expect(getHealthBarFill(40, 100).regenFraction).toBe(0.4);
    expect(getHealthBarFill(40, 100, 20).regenFraction).toBeCloseTo(0.6, 9);
    // Never past full, never behind the current fill
    expect(getHealthBarFill(90, 100, 50).regenFraction).toBe(1);
    expect(getHealthBarFill(40, 100, -5).regenFraction).toBe(0.4);
    expect(getHealthBarFill(40, 0, 20).regenFraction).toBe(0);
  });
});
