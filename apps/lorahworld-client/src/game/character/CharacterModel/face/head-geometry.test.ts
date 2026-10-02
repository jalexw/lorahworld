import { describe, expect, test } from "bun:test";
import { Vector3, type BufferGeometry } from "three";
import {
  resolveFaceFeatures,
  validChinStyles,
  validNoseStyles,
  type ChinStyle,
  type NoseStyle,
} from "@lorahworld/common/player";
import { HEAD_RADIUS } from "../hair-geometry";
import { CHEEKBONE_DIRECTION } from "./cheek-features";
import { createHeadField, HEAD_FEATURES_TOP_Y, type HeadShapeParams } from "./head-field";
import { createHeadGeometry } from "./head-geometry";
import { findFaceSurfaceZ, findSurfaceRadius } from "./head-surface";

const DEFAULT_FACE = resolveFaceFeatures(null);

function params(overrides: Partial<HeadShapeParams> = {}): HeadShapeParams {
  return {
    chinStyle: DEFAULT_FACE.chinStyle,
    cheekbones: DEFAULT_FACE.cheekbones,
    noseStyle: DEFAULT_FACE.noseStyle,
    noseSize: DEFAULT_FACE.noseSize,
    eyeSocketX: 0.25,
    eyeSocketY: 0.1,
    eyeSocketRadius: 0.17,
    ...overrides,
  };
}

function vertices(geometry: BufferGeometry): Vector3[] {
  const positions = geometry.getAttribute("position");
  const list: Vector3[] = [];
  for (let index = 0; index < positions.count; index++) {
    list.push(new Vector3().fromBufferAttribute(positions, index));
  }
  return list;
}

/** How far from the face (azimuth 0) a point on the head is, in degrees. */
function degreesFromFace(point: Vector3): number {
  return Math.abs((Math.atan2(point.x, point.z) * 180) / Math.PI);
}

describe("the sculpted head", () => {
  // A spread of faces: every chin and nose, the cheekbones at both ends
  const faces: HeadShapeParams[] = [
    ...validChinStyles.map((chinStyle: ChinStyle) => params({ chinStyle })),
    ...validNoseStyles.map((noseStyle: NoseStyle) => params({ noseStyle, noseSize: 1.4 })),
    params({ cheekbones: 0 }),
    params({ cheekbones: 1, chinStyle: "square" }),
  ];

  test.each(faces.map((face) => [`${face.chinStyle}/${face.noseStyle}/${face.cheekbones}`, face]))(
    "%s: keeps the cranium the hair and hats are fitted to",
    (_name, face) => {
      const geometry = createHeadGeometry(createHeadField(face as HeadShapeParams).field);
      for (const vertex of vertices(geometry)) {
        const radius: number = vertex.length();
        if (vertex.y > HEAD_FEATURES_TOP_Y) {
          // Above the face it is exactly the head sphere...
          expect(radius).toBeCloseTo(HEAD_RADIUS, 5);
        }
        if (degreesFromFace(vertex) > 80 || vertex.y > 0.3) {
          // ...and round the sides and back it never grows past it, so the
          // hair shells (buried in the sphere) still cover it
          expect(radius).toBeLessThanOrEqual(HEAD_RADIUS + 1e-4);
        }
      }
    },
  );

  test("HEAD_FEATURES_TOP_Y is honest: no feature changes the sphere above it", () => {
    const head = createHeadField(params({ eyeSocketRadius: 0.32, eyeSocketY: 0.1 }));
    for (let index = 0; index < 200; index++) {
      const azimuth: number = (index / 200) * Math.PI * 2;
      const y: number = HEAD_FEATURES_TOP_Y + 0.001;
      const ring: number = Math.sqrt(HEAD_RADIUS * HEAD_RADIUS - y * y);
      expect(
        Math.abs(head.field(ring * Math.sin(azimuth), y, ring * Math.cos(azimuth))),
      ).toBeLessThan(1e-6);
    }
  });

  test("faces point outward, and the mesh is closed over the head", () => {
    const geometry = createHeadGeometry(createHeadField(params()).field);
    const positions = geometry.getAttribute("position");
    const index = geometry.getIndex()!;
    const a = new Vector3();
    const b = new Vector3();
    const c = new Vector3();
    let inward: number = 0;
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(positions, index.getX(i));
      b.fromBufferAttribute(positions, index.getX(i + 1));
      c.fromBufferAttribute(positions, index.getX(i + 2));
      const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
      if (normal.dot(a.clone().add(b).add(c)) < 0) {
        inward++;
      }
    }
    expect(inward).toBe(0);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.y).toBeCloseTo(HEAD_RADIUS, 3);
  });

  test("the chin styles are visibly different", () => {
    const lowest = (chinStyle: ChinStyle): number => {
      const geometry = createHeadGeometry(createHeadField(params({ chinStyle })).field);
      geometry.computeBoundingBox();
      return geometry.boundingBox!.min.y;
    };
    const chinFront = (chinStyle: ChinStyle): number =>
      findFaceSurfaceZ(createHeadField(params({ chinStyle })).field, 0, -0.5);
    const jawWidth = (chinStyle: ChinStyle): number =>
      findSurfaceRadius(createHeadField(params({ chinStyle })).field, 0.85, -0.45, 0.28);

    // A pointed chin reaches lower than a round one...
    expect(lowest("pointed")).toBeLessThan(lowest("round"));
    // ...a strong one juts further forward...
    expect(chinFront("strong")).toBeGreaterThan(chinFront("round") + 0.02);
    // ...a square jaw stays wider than a pointed one...
    expect(jawWidth("square")).toBeGreaterThan(jawWidth("pointed") + 0.03);
    // ...and a cleft is a dent down the front of the chin
    expect(chinFront("cleft")).toBeLessThan(
      findFaceSurfaceZ(createHeadField(params({ chinStyle: "cleft" })).field, 0.06, -0.5),
    );
  });

  test("the cheekbones stand out as they are raised", () => {
    const reach = (cheekbones: number): number =>
      findSurfaceRadius(
        createHeadField(params({ cheekbones })).field,
        ...CHEEKBONE_DIRECTION,
      );
    expect(reach(1)).toBeGreaterThan(reach(0.5));
    expect(reach(0.5)).toBeGreaterThan(reach(0));
  });

  test.each([...validNoseStyles])("%s nose: stands out of the face, more so when bigger", (noseStyle) => {
    const noseFront = (noseSize: number): number => {
      const field = createHeadField(params({ noseStyle, noseSize })).field;
      let front: number = 0;
      for (let y = 0.05; y > -0.2; y -= 0.01) {
        front = Math.max(front, findFaceSurfaceZ(field, 0, y));
      }
      return front;
    };
    // Every nose but the cartoon dot clears the face's own sphere
    if (noseStyle !== "dot") {
      expect(noseFront(1)).toBeGreaterThan(HEAD_RADIUS + 0.02);
    }
    expect(noseFront(1.4)).toBeGreaterThan(noseFront(0.6));
  });

  test("builds in a reasonable time", () => {
    const head = createHeadField(params());
    createHeadGeometry(head.field);
    const started: number = performance.now();
    createHeadGeometry(head.field);
    // Generous: it is a few milliseconds warmed up, but CI machines vary
    expect(performance.now() - started).toBeLessThan(250);
  });
});
