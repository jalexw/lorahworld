import { describe, expect, test } from "bun:test";
import { Vector3, type BufferGeometry } from "three";
import { EYE_FRONT_Z, EYE_RADIUS } from "./eye-layout";
import {
  BOLD_LASH_LINE,
  createLashLineGeometry,
  createUpperLidGeometry,
  EYE_LID_RADIUS,
  lashLineThickness,
  lashRadius,
  THIN_LASH_LINE,
} from "./eye-lid-geometry";
import {
  EYE_HIGHLIGHT_LIFT,
  EYE_HIGHLIGHTS,
  EYE_STYLE_REGISTRY,
  EYE_STYLES,
  getEyeHighlightPosition,
} from "./eye-style-registry";

function vertices(geometry: BufferGeometry): Vector3[] {
  const positions = geometry.getAttribute("position");
  const list: Vector3[] = [];
  for (let index = 0; index < positions.count; index++) {
    list.push(new Vector3().fromBufferAttribute(positions, index));
  }
  return list;
}

/** The lowest point of a geometry on the front of the eye within `band` of `x`. */
function lowestFrontYAt(geometry: BufferGeometry, x: number, band: number = 0.02): number {
  return Math.min(
    ...vertices(geometry)
      .filter((point) => point.z > 0.08 && Math.abs(point.x - x) < band)
      .map((point) => point.y),
  );
}

const EDGE_Y: number = 0.7 * EYE_RADIUS;

describe("eyelids", () => {
  test("every iris style has an upper lid and a lash line; the novelty and slit eyes do not", () => {
    const lidded = EYE_STYLES.filter((style) => style.getLidGeometry).map((style) => style.id);
    expect(lidded.sort()).toEqual(["lashes", "oval", "round", "sleepy"]);
    for (const style of EYE_STYLES) {
      expect(Boolean(style.getLinerGeometry)).toBe(Boolean(style.getLidGeometry));
    }
    const round = EYE_STYLE_REGISTRY.round;
    expect(round.getLidGeometry!()).toBe(round.getLidGeometry!());
  });

  test("an open eye's lid covers the top of the eye and arches down to its corners", () => {
    const lid = createUpperLidGeometry(EDGE_Y);
    // Over the middle of the eye, its edge is where it was asked to be...
    expect(lowestFrontYAt(lid, 0)).toBeCloseTo(EDGE_Y, 2);
    // ...above the eye's centre, so the pupil shows...
    expect(lowestFrontYAt(lid, 0)).toBeGreaterThan(0);
    // ...and lower toward the corners, so it reads as an arched lid
    expect(lowestFrontYAt(lid, 0.12)).toBeLessThan(lowestFrontYAt(lid, 0) - 0.01);
    expect(lowestFrontYAt(lid, -0.12)).toBeCloseTo(lowestFrontYAt(lid, 0.12), 3);
  });

  test("the lid lies outside the eyeball, iris, pupil and catchlights, so nothing pokes through", () => {
    for (const point of vertices(createUpperLidGeometry(EDGE_Y))) {
      expect(point.length()).toBeCloseTo(EYE_LID_RADIUS, 4);
    }
    for (const style of EYE_STYLES.filter((style) => style.getLidGeometry && style.iris)) {
      for (const highlight of EYE_HIGHLIGHTS) {
        const [, , z] = getEyeHighlightPosition(style, highlight);
        expect(z + highlight.radius).toBeLessThan(EYE_LID_RADIUS);
      }
    }
    // The main catchlight stays clear of an open lid
    const main = EYE_HIGHLIGHTS[0];
    expect(main.y + main.radius).toBeLessThan(EDGE_Y);
  });

  test("the lash line covers the lid's edge, just outside it, behind the glasses", () => {
    for (const style of [THIN_LASH_LINE, BOLD_LASH_LINE]) {
      const line = createLashLineGeometry(EDGE_Y, style);
      const lowest: number = lowestFrontYAt(line, 0);
      expect(lowest).toBeLessThan(EDGE_Y);
      expect(lowest).toBeGreaterThan(EDGE_Y - 0.02);
      for (const point of vertices(line)) {
        expect(point.length()).toBeGreaterThan(EYE_LID_RADIUS);
        // The glasses' lens plane floats 0.03 head units (0.03 / 0.55 in a
        // flattened unit eye) in front of the eye's front
        expect(point.z).toBeLessThan(EYE_FRONT_Z + 0.03 / 0.55);
      }
    }
  });

  test("the lashes style's liner is bold, thickening outward, with lashes flicking past the outer corner", () => {
    expect(lashLineThickness(BOLD_LASH_LINE, 0)).toBeGreaterThan(lashLineThickness(THIN_LASH_LINE, 0));
    expect(lashLineThickness(BOLD_LASH_LINE, 1)).toBeGreaterThan(lashLineThickness(BOLD_LASH_LINE, 0));
    expect(lashLineThickness(BOLD_LASH_LINE, 0)).toBeGreaterThan(lashLineThickness(BOLD_LASH_LINE, -1));
    const points = vertices(createLashLineGeometry(EDGE_Y, BOLD_LASH_LINE)).filter(
      (point) => point.z > 0.05,
    );
    const outermost: number = Math.max(...points.map((point) => point.x));
    const innermost: number = Math.min(...points.map((point) => point.x));
    expect(outermost).toBeGreaterThan(-innermost + 0.02);
    expect(Math.max(...points.map((point) => point.y))).toBeGreaterThan(EDGE_Y + 0.03);
    expect(EYE_HIGHLIGHT_LIFT).toBeGreaterThan(0);
  });
});

describe("lashes", () => {
  test("taper from the root and round off at the end, like a brush stroke", () => {
    let previous: number = Number.POSITIVE_INFINITY;
    for (let step = 0; step <= 20; step++) {
      const radius: number = lashRadius(step / 20);
      expect(radius).toBeLessThanOrEqual(previous + 1e-12);
      previous = radius;
    }
    // Still most of its body just before it rounds off — a soft end, not a thorn...
    expect(lashRadius(0.7)).toBeGreaterThan(lashRadius(0) * 0.5);
    // ...closing in over its last stretch
    expect(lashRadius(1)).toBeLessThan(lashRadius(0.7) * 0.25);
  });
});
