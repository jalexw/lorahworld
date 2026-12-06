import { describe, expect, test } from "bun:test";
import { LENS_FLARE_SPRITES } from "@/game/world/textures/lens-flare-sprites";
import { LENS_FLARE_ELEMENTS, type ILensFlareElement } from "./lens-flare-elements";
import {
  getLensFlareElementAlong,
  getLensFlareElementOpacity,
  getLensFlareFraming,
  getLensFlareShine,
  LENS_FLARE_FRAME_FADE_END,
  LENS_FLARE_GHOST_EDGE_SHARE,
} from "./lens-flare-layout";

describe("the sun's shine into the lens", () => {
  const CLEAR_NOON = { sun_visibility: 1, sky_occlusion: 0, horizon_fade: 1, haze: 0, underwater: false };

  test("is full under a clear sky, and nothing with the setting off", () => {
    expect(getLensFlareShine(true, CLEAR_NOON)).toBe(1);
    expect(getLensFlareShine(false, CLEAR_NOON)).toBe(0);
  });

  test("goes out under water, under a roof, behind the weather and below the horizon", () => {
    expect(getLensFlareShine(true, { ...CLEAR_NOON, underwater: true })).toBe(0);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, sky_occlusion: 1 })).toBe(0);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, sun_visibility: 0 })).toBe(0);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, horizon_fade: 0 })).toBe(0);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, haze: 1 })).toBe(0);
  });

  test("dims with each of them, and stays in range whatever it is given", () => {
    expect(getLensFlareShine(true, { ...CLEAR_NOON, sun_visibility: 0.5, haze: 0.5 })).toBeCloseTo(0.25, 6);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, sun_visibility: 7, sky_occlusion: -3 })).toBe(1);
    expect(getLensFlareShine(true, { ...CLEAR_NOON, haze: Number.NaN })).toBe(0);
  });
});

describe("the flare's layout", () => {
  const glow = LENS_FLARE_ELEMENTS.find((element) => !element.ghost)!;
  const ghost = LENS_FLARE_ELEMENTS.find((element) => element.ghost)!;

  test("the whole flare shows with the sun in frame and is gone well outside it, or behind", () => {
    expect(getLensFlareFraming(0, 0, true)).toBe(1);
    expect(getLensFlareFraming(0.99, -0.99, true)).toBe(1);
    const edge = getLensFlareFraming(1.15, 0, true);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(1);
    expect(getLensFlareFraming(0, LENS_FLARE_FRAME_FADE_END, true)).toBe(0);
    expect(getLensFlareFraming(0, 0, false)).toBe(0);
    expect(getLensFlareFraming(Number.NaN, 0, true)).toBe(0);
  });

  test("an element's opacity follows the flare's intensity, and stays in range", () => {
    expect(getLensFlareElementOpacity(glow, 0, 0, 0)).toBe(0);
    expect(getLensFlareElementOpacity(glow, 0, 0, 1)).toBeCloseTo(glow.opacity, 6);
    expect(getLensFlareElementOpacity(glow, 0, 0, 0.5)).toBeCloseTo(glow.opacity / 2, 6);
    expect(getLensFlareElementOpacity(glow, 0, 0, 99)).toBe(1);
    expect(getLensFlareElementOpacity(glow, 0, 0, Number.NaN)).toBe(0);
    expect(getLensFlareElementOpacity(glow, 0, 0, -1)).toBe(0);
  });

  test("ghosts dim toward the view's corner; what sits on the sun does not", () => {
    expect(getLensFlareElementOpacity(glow, 1, 1, 1)).toBeCloseTo(glow.opacity, 6);
    expect(getLensFlareElementOpacity(ghost, 0, 0, 1)).toBeCloseTo(ghost.opacity, 6);
    expect(getLensFlareElementOpacity(ghost, 1, 1, 1)).toBeCloseTo(ghost.opacity * LENS_FLARE_GHOST_EDGE_SHARE, 6);
    expect(getLensFlareElementOpacity(ghost, 0.5, 0, 1)).toBeLessThan(ghost.opacity);
  });

  test("an element's place along the line: on the sun, the middle of the view, mirrored beyond", () => {
    const at = (offset: number): number => getLensFlareElementAlong({ ...ghost, offset } as ILensFlareElement);
    expect(at(0)).toBe(1);
    expect(at(1)).toBe(0);
    expect(at(2)).toBe(-1);
  });
});

describe("the flare's elements", () => {
  test("every element is a known sprite, of a sane size and strength", () => {
    expect(LENS_FLARE_ELEMENTS.length).toBeGreaterThan(3);
    for (const element of LENS_FLARE_ELEMENTS) {
      expect(LENS_FLARE_SPRITES).toContain(element.sprite);
      expect(element.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(element.size).toBeGreaterThan(0);
      expect(element.size).toBeLessThanOrEqual(1.2);
      expect(element.opacity).toBeGreaterThan(0);
      // Nothing is so strong it would white the view out on its own
      expect(element.opacity).toBeLessThanOrEqual(0.5);
      expect(element.offset).toBeGreaterThanOrEqual(0);
      expect(element.offset).toBeLessThanOrEqual(2);
    }
  });

  test("what sits on the sun is not a ghost, and everything along the line is", () => {
    for (const element of LENS_FLARE_ELEMENTS) {
      expect({ offset: element.offset, ghost: element.ghost }).toEqual({
        offset: element.offset,
        ghost: element.offset > 0,
      });
    }
    expect(LENS_FLARE_ELEMENTS.some((element) => element.offset === 0)).toBe(true);
    expect(LENS_FLARE_ELEMENTS.some((element) => element.offset > 1)).toBe(true);
  });
});
