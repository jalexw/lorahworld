import { describe, expect, test } from "bun:test";
import { Vector3, type BufferGeometry } from "three";
import {
  resolveFaceFeatures,
  validChinStyles,
  validHairTypes,
  type HairStyle,
} from "@lorahworld/common/player";
import { HEAD_WEARABLE_MODELS } from "@/game/equipment/wearable-models";
import { getHairStyle } from "./hair-style-registry";
import { getHairGeometry, isInsideCrown, tuckPointUnderHat, type HeadCovering } from "./hair-under-hat";
import { createFaceModel } from "./face/face-model";

/** Every hat and helmet (the pieces worn on the hair cover nothing: see `hair-accessories.test.ts`). */
const COVERINGS: [string, HeadCovering][] = Object.entries(HEAD_WEARABLE_MODELS).flatMap(([id, entry]) =>
  entry?.covering ? [[id, entry.covering] as [string, HeadCovering]] : [],
);

function forEachVertex(geometry: BufferGeometry, visit: (vertex: Vector3, index: number) => void): void {
  const positions = geometry.getAttribute("position");
  const vertex = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    visit(vertex.fromBufferAttribute(positions, index), index);
  }
}

const HAIRED: HairStyle[] = validHairTypes.filter((style) => style !== "bald");

describe("hair under a hat", () => {
  test("every head wearable says what it covers", () => {
    expect(COVERINGS.length).toBeGreaterThan(0);
    for (const [id, covering] of COVERINGS) {
      expect(covering.id).toBe(id);
      expect(covering.topY).toBeGreaterThan(covering.brimY);
      expect(covering.innerRadius(covering.brimY)).toBeGreaterThan(0);
    }
  });

  describe.each(COVERINGS)("%s", (_id, covering) => {
    test.each(HAIRED)("%s hair: nothing pokes out through the hat", (hairStyle) => {
      const tucked = getHairGeometry(hairStyle, covering)!;
      forEachVertex(tucked, (vertex) => {
        expect(isInsideCrown(covering, vertex.x, vertex.y, vertex.z)).toBe(true);
      });
    });

    test("hair hanging below the brim is left as it is", () => {
      const bare = getHairStyle("long").getGeometry()!;
      const tucked = getHairGeometry("long", covering)!;
      const under = new Vector3();
      forEachVertex(bare, (vertex, index) => {
        if (vertex.y < covering.brimY - 0.2) {
          under.fromBufferAttribute(tucked.getAttribute("position"), index);
          expect(under.distanceTo(vertex)).toBe(0);
        }
      });
    });

    test("the head itself fits inside the crown, whatever the face", () => {
      for (const chinStyle of validChinStyles) {
        const { headGeometry } = createFaceModel({
          features: resolveFaceFeatures({ chinStyle, cheekbones: 1, noseSize: 1.4 }),
          eyeType: "round",
          eyeSize: 2,
        });
        forEachVertex(headGeometry, (vertex) => {
          expect(isInsideCrown(covering, vertex.x, vertex.y, vertex.z)).toBe(true);
        });
      }
    });

    test("tucked hair is shared, and bare hair is the style's own geometry", () => {
      expect(getHairGeometry("afro", covering)).toBe(getHairGeometry("afro", covering));
      expect(getHairGeometry("afro", null)).toBe(getHairStyle("afro").getGeometry());
      expect(getHairGeometry("bald", covering)).toBeNull();
    });
  });

  test("a leaning hat's crown is followed along its lean", () => {
    const leaning: HeadCovering = {
      id: "leaning",
      brimY: 0.5,
      topY: 1,
      innerRadius: () => 0.4,
      tilt: -0.3,
    };
    const points: [number, number, number][] = [
      [0.9, 0.7, 0.2],
      [0, 1.3, -0.4],
      [-0.5, 0.6, 0.6],
    ];
    for (const [px, py, pz] of points) {
      const [x, y, z] = tuckPointUnderHat(leaning, px, py, pz);
      expect(isInsideCrown(leaning, x, y, z)).toBe(true);
    }
  });
});
