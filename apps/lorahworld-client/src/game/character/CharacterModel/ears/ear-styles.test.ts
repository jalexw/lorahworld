import { describe, expect, test } from "bun:test";
import { Box3, type BufferGeometry, Vector3 } from "three";
import { validEarStyles, validHairTypes, type EarStyle } from "@lorahworld/common/player";
import { EAR_STYLE_REGISTRY, EAR_STYLES } from "./ear-styles";
import { EAR_CENTER } from "./ear-geometry";
import { HEAD_WEARABLE_MODELS } from "@/game/equipment/wearable-models";
import { isInsideCrown } from "../hair-under-hat";
import { HEAD_RADIUS } from "../hair-geometry";
import { EYE_SOCKET_X, EYE_SOCKET_Y, EYE_SOCKET_Z } from "../eye-layout";
import { getHairStyle } from "../hair-style-registry";

function forEachVertex(geometry: BufferGeometry, visit: (vertex: Vector3) => void): void {
  const positions = geometry.getAttribute("position");
  const vertex = new Vector3();
  for (let index = 0; index < positions.count; index++) {
    visit(vertex.fromBufferAttribute(positions, index));
  }
}

function boundsOf(geometry: BufferGeometry): Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
}

describe("ear styles", () => {
  test("draws every ear style the shared schema allows, in its order", () => {
    expect(EAR_STYLES.map((style) => style.id)).toEqual([...validEarStyles]);
    for (const id of validEarStyles) {
      expect(EAR_STYLE_REGISTRY[id].label.length).toBeGreaterThan(0);
    }
  });

  test.each([...validEarStyles])("%s: is shared, and grows out of the side of the head", (id: EarStyle) => {
    const { outer, bowl } = EAR_STYLE_REGISTRY[id].getGeometry();
    expect(EAR_STYLE_REGISTRY[id].getGeometry().outer).toBe(outer);
    let rooted: boolean = false;
    let standsOut: boolean = false;
    forEachVertex(outer, (vertex) => {
      rooted ||= vertex.length() < HEAD_RADIUS - 0.03;
      standsOut ||= vertex.x > HEAD_RADIUS + 0.06;
    });
    expect(rooted).toBe(true);
    expect(standsOut).toBe(true);
    // The right ear is on the right; the bowl sits on it
    expect(boundsOf(outer).min.x).toBeGreaterThan(0.4);
    expect(boundsOf(outer).containsBox(boundsOf(bowl).expandByScalar(-0.02))).toBe(true);
  });

  test("the pointed ears reach higher than the round, the elf's highest, its point swept back", () => {
    const top = (id: EarStyle): number => boundsOf(EAR_STYLE_REGISTRY[id].getGeometry().outer).max.y;
    expect(top("pointed")).toBeGreaterThan(top("round") + 0.03);
    expect(top("elf")).toBeGreaterThan(top("pointed") + 0.05);
    // The elf's point sweeps back behind the middle of its ear
    let tip: Vector3 = new Vector3(0, -Infinity, 0);
    forEachVertex(EAR_STYLE_REGISTRY.elf.getGeometry().outer, (vertex) => {
      if (vertex.y > tip.y) {
        tip = vertex.clone();
      }
    });
    expect(tip.z).toBeLessThan(EAR_CENTER.z - 0.05);
  });

  test.each([...validEarStyles])("%s: stays clear of the eyes", (id: EarStyle) => {
    const eyes = new Box3(
      new Vector3(-(EYE_SOCKET_X + 0.17), EYE_SOCKET_Y - 0.3, EYE_SOCKET_Z - 0.05),
      new Vector3(EYE_SOCKET_X + 0.17, EYE_SOCKET_Y + 0.2, 1.5),
    );
    forEachVertex(EAR_STYLE_REGISTRY[id].getGeometry().outer, (vertex) => {
      expect(eyes.containsPoint(vertex)).toBe(false);
    });
  });

  test.each([...validEarStyles])("%s: sits below the brim of every hat", (id: EarStyle) => {
    for (const entry of Object.values(HEAD_WEARABLE_MODELS)) {
      const covering = entry?.covering;
      if (!covering) {
        continue; // worn on the hair, pressing nothing down
      }
      forEachVertex(EAR_STYLE_REGISTRY[id].getGeometry().outer, (vertex) => {
        expect(isInsideCrown(covering, vertex.x, vertex.y, vertex.z)).toBe(true);
      });
    }
  });

  test("long hair, bobs, afros, curls and dreads cover the ears; short cuts leave them showing", () => {
    for (const hairStyle of ["long", "long_swept", "half_up", "bob", "afro", "curly", "dreads"] as const) {
      expect(getHairStyle(hairStyle).coversEars).toBe(true);
    }
    for (const hairStyle of ["short", "buzz", "fade", "bald", "ponytail", "bun"] as const) {
      expect(getHairStyle(hairStyle).coversEars ?? false).toBe(false);
    }
    expect(validHairTypes.length).toBeGreaterThan(0);
  });
});
