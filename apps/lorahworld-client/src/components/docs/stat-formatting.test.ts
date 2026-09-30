import { describe, expect, test } from "bun:test";
import {
  formatDistance,
  formatDuration,
  formatList,
  formatNumber,
  formatPercent,
  formatTerrainTypeName,
  formatRadiansAsDegrees,
  formatSeconds,
  formatSpeed,
} from "./stat-formatting";

describe("formatNumber", () => {
  test("drops trailing zeroes", () => {
    expect(formatNumber(1.0)).toBe("1");
    expect(formatNumber(2.5)).toBe("2.5");
    expect(formatNumber(25)).toBe("25");
  });

  test("rounds to two fraction digits by default", () => {
    expect(formatNumber(0.4499)).toBe("0.45");
    expect(formatNumber(2.0944)).toBe("2.09");
  });

  test("rejects values that are not finite numbers", () => {
    expect(() => formatNumber(Number.NaN)).toThrow(TypeError);
    expect(() => formatNumber(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe("unit formatters", () => {
  test("append their unit", () => {
    expect(formatSeconds(0.5)).toBe("0.5s");
    expect(formatSeconds(1.0)).toBe("1s");
    expect(formatDistance(2.5)).toBe("2.5 units");
    expect(formatSpeed(25)).toBe("25 units/s");
  });
});

describe("formatDuration", () => {
  test("splits minutes from seconds, and stays in seconds under a minute", () => {
    expect(formatDuration(300)).toBe("5 min");
    expect(formatDuration(90)).toBe("1 min 30s");
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(37.5)).toBe("37.5s");
    expect(formatDuration(120.004)).toBe("2 min");
  });
});

describe("formatPercent", () => {
  test("renders a fraction as a percentage", () => {
    expect(formatPercent(0.15)).toBe("15%");
    expect(formatPercent(3)).toBe("300%");
    expect(formatPercent(0.125)).toBe("12.5%");
  });
});

describe("formatList", () => {
  test("joins the last item with the conjunction", () => {
    expect(formatList(["Grass", "Dirt", "Dry grass"], "or")).toBe("Grass, Dirt or Dry grass");
    expect(formatList(["Oak", "Birch"])).toBe("Oak and Birch");
    expect(formatList(["Hoe"])).toBe("Hoe");
    expect(formatList([])).toBe("");
  });
});

describe("formatTerrainTypeName", () => {
  test("turns a terrain type id into words", () => {
    expect(formatTerrainTypeName("GRASS")).toBe("Grass");
    expect(formatTerrainTypeName("DRY_GRASS")).toBe("Dry grass");
  });
});

describe("formatRadiansAsDegrees", () => {
  test("renders whole degrees", () => {
    expect(formatRadiansAsDegrees((2 * Math.PI) / 3)).toBe("120°");
    expect(formatRadiansAsDegrees(Math.PI)).toBe("180°");
    expect(formatRadiansAsDegrees(0)).toBe("0°");
  });
});
