import { describe, expect, test } from "bun:test";
import type { BackdropStar } from "@/components/sky-backdrop/star-field";
import { STAR_FIELDS } from "@/components/sky-backdrop/sky-backdrop-layers";
import { placeStillSkyStars } from "./still-sky";

const STARS: BackdropStar[] = [
  { x: 0, y: 0, radius: 1, alpha: 0.5 },
  { x: 50, y: 25, radius: 0.6, alpha: 1 },
  { x: 100, y: 72, radius: 1.7, alpha: 0.8 },
];

describe("placeStillSkyStars", () => {
  test("places each star on its spot in the picture's pixels", () => {
    const placed = placeStillSkyStars(STARS, 1200, 630, 1);
    expect(placed.map(({ cx, cy }) => [cx, cy])).toEqual([
      [0, 0],
      [600, 157.5],
      [1200, 453.6],
    ]);
  });

  test("scales the radii and keeps each star's peak brightness", () => {
    const placed = placeStillSkyStars(STARS, 100, 100, 2);
    expect(placed.map(({ r }) => r)).toEqual([2, 1.2, 3.4]);
    expect(placed.map(({ opacity }) => opacity)).toEqual([0.5, 1, 0.8]);
  });
});

describe("STAR_FIELDS", () => {
  test("are the title screen's three layers of stars", () => {
    expect(STAR_FIELDS.map((field) => field.length)).toEqual([70, 55, 40]);
  });
});
