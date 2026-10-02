import { describe, expect, test } from "bun:test";
import { Vector3, type BufferGeometry } from "three";
import {
  resolveFaceFeatures,
  validChinStyles,
  validMouthStyles,
  validNoseStyles,
  type MouthStyle,
} from "@lorahworld/common/player";
import { CHIN_STYLE_REGISTRY, CHIN_STYLES } from "./chin-styles";
import { NOSE_STYLE_REGISTRY, NOSE_STYLES } from "./nose-styles";
import { MOUTH_STYLE_REGISTRY, MOUTH_STYLES } from "./mouth-styles";
import { createFaceModel, faceModelKey } from "./face-model";
import { getFaceColors } from "./face-colors";
import { createTaperedTubeGeometry } from "./tube-geometry";

function bounds(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
}

describe("face style registries", () => {
  test("draw every style the shared schema allows, in its order, labelled", () => {
    expect(CHIN_STYLES.map((style) => style.id)).toEqual([...validChinStyles]);
    expect(NOSE_STYLES.map((style) => style.id)).toEqual([...validNoseStyles]);
    expect(MOUTH_STYLES.map((style) => style.id)).toEqual([...validMouthStyles]);
    for (const style of [...CHIN_STYLES, ...NOSE_STYLES, ...MOUTH_STYLES]) {
      expect(style.label.trim().length).toBeGreaterThan(0);
      expect(style.description.trim().length).toBeGreaterThan(0);
    }
    for (const id of validChinStyles) expect(CHIN_STYLE_REGISTRY[id].id).toBe(id);
    for (const id of validNoseStyles) expect(NOSE_STYLE_REGISTRY[id].id).toBe(id);
    for (const id of validMouthStyles) expect(MOUTH_STYLE_REGISTRY[id].id).toBe(id);
  });

  test.each([...validMouthStyles])("%s mouth: has parts, and the smile lifts its corners", (id: MouthStyle) => {
    const parts = MOUTH_STYLE_REGISTRY[id].build(0);
    expect(parts.length).toBeGreaterThan(0);
    // A small mouth, centred on its anchor
    for (const part of parts) {
      const box = bounds(part.geometry);
      expect(box.max.x - box.min.x).toBeLessThan(0.3);
      expect(Math.abs(box.max.x + box.min.x)).toBeLessThan(0.06);
    }
    /** The height of the mouth's right corner. */
    const corner = (smile: number): number => {
      let y: number = Number.NEGATIVE_INFINITY;
      let x: number = Number.NEGATIVE_INFINITY;
      const vertex = new Vector3();
      for (const part of MOUTH_STYLE_REGISTRY[id].build(smile)) {
        const positions = part.geometry.getAttribute("position");
        for (let index = 0; index < positions.count; index++) {
          vertex.fromBufferAttribute(positions, index);
          if (vertex.x > x + 1e-6) {
            x = vertex.x;
            y = vertex.y;
          }
        }
      }
      return y;
    };
    expect(corner(1)).toBeGreaterThan(corner(-1));
  });

  test("open mouths show their inside; closed ones do not", () => {
    const colors = (id: MouthStyle) => MOUTH_STYLE_REGISTRY[id].build(0.4).map((part) => part.color);
    expect(colors("grin")).toContain("mouthInterior");
    expect(colors("grin")).toContain("teeth");
    expect(colors("open")).toContain("mouthInterior");
    expect(colors("cheeky")).toContain("tongue");
    expect(colors("lips")).not.toContain("mouthInterior");
  });

  test("tubes (brows, lips) face outward", () => {
    const tube = createTaperedTubeGeometry(
      [[-0.2, 0, 0], [0, 0, 0], [0.2, 0, 0]],
      { radius: () => 0.02, lengthSegments: 8 },
    );
    const positions = tube.getAttribute("position");
    const index = tube.getIndex()!;
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(positions, index.getX(i));
      b.fromBufferAttribute(positions, index.getX(i + 1));
      c.fromBufferAttribute(positions, index.getX(i + 2));
      const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
      const centroid = a.clone().add(b).add(c).divideScalar(3);
      const axis = new Vector3(Math.max(-0.2, Math.min(0.2, centroid.x)), 0, 0);
      expect(normal.dot(centroid.sub(axis))).toBeGreaterThan(-1e-9);
    }
  });
});

describe("face model", () => {
  test("a face's parts sit on its head, and its key tells faces apart", () => {
    const input = { features: resolveFaceFeatures({ mouthStyle: "grin" }), eyeType: "round" as const, eyeSize: 1 };
    const model = createFaceModel(input);
    for (const part of model.mouthParts) {
      const box = bounds(part.geometry);
      // Wrapped onto the face, not floating in front of it
      expect(box.max.z).toBeLessThan(model.layout.mouth[2] + 0.06);
      expect(box.min.z).toBeGreaterThan(model.layout.mouth[2] - 0.12);
    }
    expect(faceModelKey(input)).toBe(faceModelKey({ ...input }));
    expect(faceModelKey(input)).not.toBe(
      faceModelKey({ ...input, features: { ...input.features, smile: -0.5 } }),
    );
    expect(faceModelKey(input)).not.toBe(faceModelKey({ ...input, eyeSize: 1.2 }));
  });

  test("lips and brows take their colours from the skin and hair", () => {
    const fair = getFaceColors("#fdbcb4", "#f5d76e");
    const dark = getFaceColors("#8d5524", "#000000");
    expect(fair.lip).not.toBe(dark.lip);
    expect(fair.brow).not.toBe(dark.brow);
  });
});
