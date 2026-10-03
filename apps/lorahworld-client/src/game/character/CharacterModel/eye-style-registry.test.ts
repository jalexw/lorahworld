import { describe, expect, test } from "bun:test";
import { Box3, type BufferGeometry } from "three";
import { validEyeTypes, type EyeType } from "@lorahworld/common/player";
import {
  createHeartShape,
  createStarShape,
  EYE_HIGHLIGHT_LIFT,
  EYE_HIGHLIGHTS,
  EYE_STYLE_REGISTRY,
  EYE_STYLES,
  getEyeHighlightGeometry,
  getEyeHighlightPosition,
  getEyeStyle,
} from "./eye-style-registry";
import { EYE_FRONT_Z, EYE_SOCKET_X } from "./eye-layout";

function boundsOf(geometry: BufferGeometry): Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
}

/** The lowest point of a geometry over the middle of the eye's front. */
function lowestFrontY(geometry: BufferGeometry): number {
  const positions = geometry.getAttribute("position");
  let lowest: number = Number.POSITIVE_INFINITY;
  for (let index = 0; index < positions.count; index++) {
    if (positions.getZ(index) > 0.1 && Math.abs(positions.getX(index)) < 0.03) {
      lowest = Math.min(lowest, positions.getY(index));
    }
  }
  return lowest;
}

describe("eye style registry", () => {
  test("draws every eye style the shared schema allows", () => {
    for (const eyeType of validEyeTypes) {
      expect(getEyeStyle(eyeType).id).toBe(eyeType);
    }
    expect(EYE_STYLES.map((style) => style.id)).toEqual([...validEyeTypes]);
  });

  test.each([...validEyeTypes])(
    "%s: the pupil pokes out in front of the eyeball",
    (eyeType: EyeType) => {
      const style = EYE_STYLE_REGISTRY[eyeType];
      const eyeFront: number = boundsOf(style.getEyeGeometry()).max.z;
      const pupilFront: number =
        style.pupilZ + boundsOf(style.getPupilGeometry()).max.z;

      // A pupil buried inside the eyeball is invisible — which is what the
      // old fixed-size pupil did once the eye grew past it.
      expect(pupilFront).toBeGreaterThan(eyeFront);
      // ...but it stays a feature on the eye's surface, not a nose.
      expect(pupilFront - eyeFront).toBeLessThan(0.08);
    },
  );

  test.each([...validEyeTypes])(
    "%s: the eyeball reaches the shared front plane the pupil and glasses are fitted to",
    (eyeType: EyeType) => {
      const bounds: Box3 = boundsOf(EYE_STYLE_REGISTRY[eyeType].getEyeGeometry());
      expect(bounds.max.z).toBeCloseTo(EYE_FRONT_Z, 2);
      // The back of the eyeball stays inside the head.
      expect(bounds.min.z).toBeLessThan(0);
    },
  );

  test.each([...validEyeTypes])(
    "%s: `extent` is the eyeball's true reach from the socket, and it clears the other eye",
    (eyeType: EyeType) => {
      const style = EYE_STYLE_REGISTRY[eyeType];
      const bounds: Box3 = boundsOf(style.getEyeGeometry());
      const reach: number = Math.max(
        Math.abs(bounds.min.x),
        Math.abs(bounds.max.x),
        Math.abs(bounds.min.y),
        Math.abs(bounds.max.y),
      );

      expect(style.extent).toBeGreaterThanOrEqual(reach - 0.01);
      expect(style.extent).toBeLessThanOrEqual(reach + 0.03);
      // Two size-1 eyes never touch across the nose.
      expect(style.extent).toBeLessThan(EYE_SOCKET_X);
    },
  );

  test("the eye styles are visibly different shapes", () => {
    const round = boundsOf(EYE_STYLE_REGISTRY.round.getEyeGeometry());
    const oval = boundsOf(EYE_STYLE_REGISTRY.oval.getEyeGeometry());
    const star = boundsOf(EYE_STYLE_REGISTRY.star.getEyeGeometry());

    // An oval is taller than it is wide; a round eye is not.
    expect(oval.max.y - oval.min.y).toBeGreaterThan(oval.max.x - oval.min.x);
    expect(round.max.y - round.min.y).toBeCloseTo(round.max.x - round.min.x, 5);
    // A star is a flat plate: much wider than it is deep.
    expect(star.max.x - star.min.x).toBeGreaterThan(star.max.z - star.min.z);
  });

  test("the iris styles layer sclera, iris, pupil and catchlight outward", () => {
    const withIris = EYE_STYLES.filter((style) => style.iris !== undefined).map(
      (style) => style.id,
    );
    // The cat's slit eye and the novelty shapes stay whole-coloured
    expect(withIris.sort()).toEqual(["lashes", "oval", "round", "sleepy", "square"]);
    for (const style of EYE_STYLES) {
      if (!style.iris) continue;
      const eyeFront: number = boundsOf(style.getEyeGeometry()).max.z;
      const irisBounds: Box3 = boundsOf(style.iris.getGeometry());
      const irisFront: number = style.iris.z + irisBounds.max.z;
      const pupilBounds: Box3 = boundsOf(style.getPupilGeometry());
      const pupilFront: number = style.pupilZ + pupilBounds.max.z;
      // Each layer shows in front of the one under it...
      expect(irisFront).toBeGreaterThan(eyeFront);
      expect(pupilFront).toBeGreaterThan(irisFront);
      // ...and the pupil is a smaller disc than the iris, the iris than the eye
      expect(pupilBounds.max.x).toBeLessThan(irisBounds.max.x);
      expect(irisBounds.max.x).toBeLessThan(boundsOf(style.getEyeGeometry()).max.x);
      // The catchlights sit on the iris, just proud of the pupil — the
      // main one on its upper edge
      for (const highlight of EYE_HIGHLIGHTS) {
        const [hx, hy, hz] = getEyeHighlightPosition(style, highlight);
        expect(Math.hypot(hx, hy) + highlight.radius).toBeLessThan(irisBounds.max.x);
        expect(hz + highlight.radius).toBeCloseTo(pupilFront + EYE_HIGHLIGHT_LIFT, 5);
      }
      expect(getEyeHighlightPosition(style, EYE_HIGHLIGHTS[0])[1]).toBeGreaterThan(0);
    }
    // A big sparkle and a smaller one
    expect(EYE_HIGHLIGHTS.length).toBeGreaterThan(1);
    expect(EYE_HIGHLIGHTS[0].radius).toBeGreaterThan(EYE_HIGHLIGHTS[1]!.radius);
    expect(getEyeHighlightGeometry(EYE_HIGHLIGHTS[0])).toBe(
      getEyeHighlightGeometry(EYE_HIGHLIGHTS[0]),
    );
  });

  test("the sleepy lid covers the top of the eyeball and leaves the bottom showing", () => {
    const sleepy = EYE_STYLE_REGISTRY.sleepy;
    const lid: Box3 = boundsOf(sleepy.getLidGeometry!());
    const eye: Box3 = boundsOf(sleepy.getEyeGeometry());

    expect(lid.max.y).toBeGreaterThanOrEqual(eye.max.y);
    // Over the front of the eye it droops just past the middle, leaving
    // the bottom of the eye showing (behind, inside the head, it reaches
    // further down)
    const frontLowest: number = lowestFrontY(sleepy.getLidGeometry!());
    expect(frontLowest).toBeLessThan(0);
    expect(frontLowest).toBeGreaterThan(eye.min.y / 2);
    // The lid sits on the outside of the eyeball.
    expect(lid.max.z).toBeGreaterThan(eye.max.z);
  });

  test("geometry is built once per style and shared", () => {
    for (const style of EYE_STYLES) {
      expect(style.getEyeGeometry()).toBe(style.getEyeGeometry());
      expect(style.getPupilGeometry()).toBe(style.getPupilGeometry());
    }
  });
});

describe("eye outlines", () => {
  test("a star has five points, the first straight up", () => {
    const points = createStarShape(1, 0.5).getPoints(1);
    // 10 corners plus the closing point back at the start.
    expect(points).toHaveLength(11);
    expect(points[0]!.x).toBeCloseTo(0);
    expect(points[0]!.y).toBeCloseTo(1);
    const outer = points.filter((_, index) => index % 2 === 0 && index < 10);
    for (const corner of outer) {
      expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1);
    }
  });

  test("a heart is symmetric, with its point at the bottom", () => {
    const points = createHeartShape(0.4, 0.4).getPoints(6);
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);

    expect(Math.min(...xs)).toBeCloseTo(-0.2, 2);
    expect(Math.max(...xs)).toBeCloseTo(0.2, 2);
    expect(Math.min(...ys)).toBeCloseTo(-0.2, 2);
    expect(Math.max(...ys)).toBeCloseTo(0.2, 2);
    // The lowest point is on the centre line.
    const lowest = points.reduce((a, b) => (a.y < b.y ? a : b));
    expect(lowest.x).toBeCloseTo(0);
  });
});
