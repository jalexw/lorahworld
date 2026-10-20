import { describe, expect, test } from "bun:test";
import { createSeededRandom } from "../shared/effect-seed";
import { buildChainBolt, chainLeapFlash, CHAIN_BOLT_LEAP_DELAY_MS } from "./chain-bolt";

const PATH: [number, number, number][] = [
  [0, 1.4, 0],
  [8, 1, 0],
  [8, 1, 5],
  [3, 2, 6],
];

describe("buildChainBolt", () => {
  test("makes one leap per pair of points, in order", () => {
    const leaps = buildChainBolt(createSeededRandom(7), PATH);
    expect(leaps.map((leap) => leap.index)).toEqual([0, 1, 2]);
  });

  test("leaves from and lands exactly on the points it joins", () => {
    const leaps = buildChainBolt(createSeededRandom(7), PATH);
    leaps.forEach((leap, index) => {
      expect(leap.points[0]).toEqual(PATH[index]!);
      expect(leap.points[leap.points.length - 1]).toEqual(PATH[index + 1]!);
    });
  });

  test("kinks a leap without straying far from the line", () => {
    const [leap] = buildChainBolt(createSeededRandom(3), [
      [0, 0, 0],
      [10, 0, 0],
    ]);
    expect(leap!.points.length).toBeGreaterThan(3);
    for (const point of leap!.points) {
      expect(Math.abs(point[1])).toBeLessThanOrEqual(0.4);
      expect(Math.abs(point[2])).toBeLessThanOrEqual(0.4);
    }
  });

  test("a single point makes no bolt", () => {
    expect(buildChainBolt(createSeededRandom(1), [[0, 0, 0]])).toEqual([]);
  });

  test("is the same for the same dice", () => {
    expect(buildChainBolt(createSeededRandom(11), PATH)).toEqual(
      buildChainBolt(createSeededRandom(11), PATH),
    );
  });
});

describe("chainLeapFlash", () => {
  test("each leap stays dark until its turn, then strikes", () => {
    expect(chainLeapFlash(0, 0, 700)).toBe(1);
    expect(chainLeapFlash(2, CHAIN_BOLT_LEAP_DELAY_MS * 2 - 1, 700)).toBe(0);
    expect(chainLeapFlash(2, CHAIN_BOLT_LEAP_DELAY_MS * 2 + 10, 700)).toBe(1);
  });

  test("every leap has gone out by the end", () => {
    for (let index = 0; index < 5; index++) {
      expect(chainLeapFlash(index, 700, 700)).toBe(0);
    }
  });
});
