import { describe, expect, test } from "bun:test";
import {
  ARRIVAL_IRIS_CLOSED_PERCENT,
  ARRIVAL_IRIS_OPEN_PERCENT,
  ARRIVAL_IRIS_STILL_PERCENT,
  arrivalIrisStyle,
} from "./arrival-iris";

function openingPercent(background: string): number {
  const match = /rgba\(11, 14, 26, 0\) ([\d.]+)%/.exec(background);
  if (!match) {
    throw new Error(`no opening in ${background}`);
  }
  return Number(match[1]);
}

describe("arrivalIrisStyle", () => {
  test("closed, it leaves a small round opening in the night blue", () => {
    const style = arrivalIrisStyle(0);
    expect(openingPercent(style.background)).toBe(ARRIVAL_IRIS_CLOSED_PERCENT);
    expect(style.background).toContain("rgba(212, 169, 79, 0.12)");
    expect(style.opacity).toBe(1);
  });

  test("opening, it widens out past the corners and fades away", () => {
    expect(openingPercent(arrivalIrisStyle(0.5).background)).toBeCloseTo(
      (ARRIVAL_IRIS_CLOSED_PERCENT + ARRIVAL_IRIS_OPEN_PERCENT) / 2,
    );
    expect(arrivalIrisStyle(0.5).opacity).toBe(1);
    const open = arrivalIrisStyle(1);
    expect(openingPercent(open.background)).toBe(ARRIVAL_IRIS_OPEN_PERCENT);
    expect(open.opacity).toBe(0);
  });

  test("with reduced motion it stays still and only fades", () => {
    expect(openingPercent(arrivalIrisStyle(0, true).background)).toBe(ARRIVAL_IRIS_STILL_PERCENT);
    expect(openingPercent(arrivalIrisStyle(0.8, true).background)).toBe(ARRIVAL_IRIS_STILL_PERCENT);
    expect(arrivalIrisStyle(0.5, true).opacity).toBeCloseTo(0.5);
  });
});
