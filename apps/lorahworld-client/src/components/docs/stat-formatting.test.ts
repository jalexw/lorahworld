import { describe, expect, test } from "bun:test";
import {
  formatDistance,
  formatNumber,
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

describe("formatRadiansAsDegrees", () => {
  test("renders whole degrees", () => {
    expect(formatRadiansAsDegrees((2 * Math.PI) / 3)).toBe("120°");
    expect(formatRadiansAsDegrees(Math.PI)).toBe("180°");
    expect(formatRadiansAsDegrees(0)).toBe("0°");
  });
});
