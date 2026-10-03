import { describe, expect, test } from "bun:test";
import { Box3, type BufferGeometry, Vector3 } from "three";
import {
  DefaultCharacterAppearance,
  validHairTypes,
  type HairStyle,
} from "@lorahworld/common/player";
import {
  getHairStyle,
  HAIR_STYLE_REGISTRY,
  HAIR_STYLES,
} from "./hair-style-registry";
import { HEAD_RADIUS } from "./hair-geometry";
import { EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z } from "./eye-layout";

/** Every style that draws something. */
const HAIRED_STYLES: readonly HairStyle[] = validHairTypes.filter(
  (hairStyle: HairStyle): boolean => hairStyle !== "bald",
);

function geometryOf(hairStyle: HairStyle): BufferGeometry {
  const geometry: BufferGeometry | null = getHairStyle(hairStyle).getGeometry();
  if (!geometry) {
    throw new Error(`${hairStyle} has no geometry!`);
  }
  return geometry;
}

function boundsOf(geometry: BufferGeometry): Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
}

function forEachVertex(
  geometry: BufferGeometry,
  visit: (vertex: Vector3) => void,
): void {
  const positions = geometry.getAttribute("position");
  const vertex = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    visit(vertex.fromBufferAttribute(positions, index));
  }
}

/**
 * The box in front of the face the eyes and glasses occupy: any visible hair
 * vertex in here would hang over the eyes. Its top is a little above the top
 * of a size-1 eye, so a fringe may come close but not cover them.
 */
const EYE_ZONE = new Box3(
  new Vector3(-(EYE_SOCKET_X + 0.17), EYE_SOCKET_Y - 0.3, EYE_SOCKET_Z - 0.05),
  new Vector3(EYE_SOCKET_X + 0.17, EYE_SOCKET_Y + 0.2, 1.5),
);

describe("hair style registry", () => {
  test("draws every hair style the shared schema allows, in the schema's order", () => {
    for (const hairStyle of validHairTypes) {
      expect(getHairStyle(hairStyle).id).toBe(hairStyle);
    }
    expect(HAIR_STYLES.map((style) => style.id)).toEqual([...validHairTypes]);
  });

  test("gives every style a label and a description", () => {
    for (const style of HAIR_STYLES) {
      expect(style.label.trim().length).toBeGreaterThan(0);
      expect(style.description.trim().length).toBeGreaterThan(0);
    }
    const labels = new Set(HAIR_STYLES.map((style) => style.label));
    expect(labels.size).toBe(HAIR_STYLES.length);
  });

  test("bald draws nothing", () => {
    expect(HAIR_STYLE_REGISTRY.bald.getGeometry()).toBeNull();
  });

  test("the default appearance's hair style has geometry", () => {
    expect(geometryOf(DefaultCharacterAppearance.hairStyle).getAttribute("position").count)
      .toBeGreaterThan(0);
  });

  test.each([...HAIRED_STYLES])(
    "%s: builds one shared, merged geometry with positions and normals",
    (hairStyle: HairStyle) => {
      const geometry: BufferGeometry = geometryOf(hairStyle);
      expect(geometry.getAttribute("position").count).toBeGreaterThan(0);
      expect(geometry.getAttribute("normal").count).toBe(
        geometry.getAttribute("position").count,
      );
      expect(geometry.index).not.toBeNull();
      // Memoized: every character wearing the style shares the geometry.
      expect(getHairStyle(hairStyle).getGeometry()).toBe(geometry);
    },
  );

  test.each([...HAIRED_STYLES])(
    "%s: sits on the head rather than floating above or sinking inside it",
    (hairStyle: HairStyle) => {
      const bounds: Box3 = boundsOf(geometryOf(hairStyle));
      // Something shows above the scalp...
      expect(bounds.max.y).toBeGreaterThan(HEAD_RADIUS);
      // ...but no style is a hat floating way above the head.
      expect(bounds.max.y).toBeLessThan(HEAD_RADIUS + 0.6);
      // Every style is anchored to the scalp: some of it lies within the head.
      let touchesHead: boolean = false;
      forEachVertex(geometryOf(hairStyle), (vertex: Vector3): void => {
        if (vertex.length() < HEAD_RADIUS) {
          touchesHead = true;
        }
      });
      expect(touchesHead).toBe(true);
    },
  );

  test.each([...HAIRED_STYLES])(
    "%s: keeps the hairline above the eyes",
    (hairStyle: HairStyle) => {
      let coversEyes: boolean = false;
      forEachVertex(geometryOf(hairStyle), (vertex: Vector3): void => {
        // Vertices inside the head sphere (the shells' buried inner faces,
        // spike roots) are hidden by the head and cannot cover anything.
        const visible: boolean = vertex.length() > HEAD_RADIUS;
        if (visible && EYE_ZONE.containsPoint(vertex)) {
          coversEyes = true;
        }
      });
      expect(coversEyes).toBe(false);
    },
  );

  test.each([...HAIRED_STYLES])(
    "%s: has no stray NaN vertices",
    (hairStyle: HairStyle) => {
      forEachVertex(geometryOf(hairStyle), (vertex: Vector3): void => {
        expect(Number.isFinite(vertex.x)).toBe(true);
        expect(Number.isFinite(vertex.y)).toBe(true);
        expect(Number.isFinite(vertex.z)).toBe(true);
      });
    },
  );

  test("long styles hang below the head, short ones do not", () => {
    for (const hairStyle of [
      "long",
      "long_swept",
      "half_up",
      "bob",
      "ponytail",
      "high_ponytail",
      "pigtails",
      "french_braids",
    ] as const) {
      expect(boundsOf(geometryOf(hairStyle)).min.y).toBeLessThan(-0.6);
    }
    for (const hairStyle of [
      "short",
      "buzz",
      "fade",
      "combover",
      "undercut",
      "slicked",
      "quiff",
      "swept",
      "spiky",
    ] as const) {
      expect(boundsOf(geometryOf(hairStyle)).min.y).toBeGreaterThan(-0.5);
    }
  });
});
