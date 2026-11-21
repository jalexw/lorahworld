import { describe, expect, test } from "bun:test";
import { Box3, Matrix4, Vector3, type BufferGeometry } from "three";
import { validEarStyles, validHairTypes, type HairStyle } from "@lorahworld/common/player";
import { HAIR_ACCESSORY_ITEM_TYPE_IDS, type HairAccessoryItemTypeId } from "@lorahworld/common/Inventory";
import { HEAD_RADIUS } from "@/game/character/CharacterModel/hair-geometry/head-space";
import { HEAD_FEATURES_TOP_Y } from "@/game/character/CharacterModel/face/head-field";
import { EAR_STYLE_REGISTRY } from "@/game/character/CharacterModel/ears/ear-styles";
import { HAIR_ACCESSORY_TOP_Y, HEAD_WEARABLE_MODELS } from "../../wearable-models";
import { getBowGeometry } from "../bow/bow-geometry";
import { getBandPieceGeometry, HAIR_RIBBON, HEADBAND } from "./band-pieces";
import { getFlowerCrownGeometry } from "./flower-crown-geometry";
import { createTiaraGemGeometry, createTiaraOrnamentGeometry, TIARA } from "./tiara-geometry";
import {
  createCrownGemGeometry,
  createCrownGoldGeometry,
  createCrownPearlGeometry,
} from "./crown-geometry";
import type { IHeadSeat } from "./accessory-seats";
import {
  HAIR_BOW,
  HAIR_RIBBON_BOW,
  hairBowSeat,
  hairRibbonBowSeat,
  princessCrownSeatY,
  tiaraOrnamentSeat,
} from "./accessory-placements";
import { getHairReachMap, hairReachToward } from "./hair-fit";

function placed(geometry: BufferGeometry, seat: IHeadSeat): BufferGeometry {
  return geometry.clone().applyMatrix4(new Matrix4().compose(seat.position, seat.quaternion, new Vector3(1, 1, 1)));
}

/** Every mesh of a piece as it is drawn on a hair style, in head space. */
function accessoryParts(id: HairAccessoryItemTypeId, hairStyle: HairStyle): BufferGeometry[] {
  switch (id) {
    case "headband":
      return [getBandPieceGeometry(HEADBAND, hairStyle)];
    case "hair_bow":
    case "polka_dot_bow":
      return [placed(getBowGeometry(HAIR_BOW).geometry, hairBowSeat(hairStyle))];
    case "hair_ribbon":
      return [
        getBandPieceGeometry(HAIR_RIBBON, hairStyle),
        placed(getBowGeometry(HAIR_RIBBON_BOW).geometry, hairRibbonBowSeat(hairStyle)),
      ];
    case "flower_crown":
      return [getFlowerCrownGeometry(hairStyle)];
    case "tiara": {
      const seat = tiaraOrnamentSeat(hairStyle);
      return [
        getBandPieceGeometry(TIARA, hairStyle),
        placed(createTiaraOrnamentGeometry(), seat),
        placed(createTiaraGemGeometry(), seat),
      ];
    }
    case "princess_crown": {
      const y: number = princessCrownSeatY(hairStyle);
      return [createCrownGoldGeometry(), createCrownPearlGeometry(), createCrownGemGeometry()].map((part) =>
        part.translate(0, y, 0),
      );
    }
  }
}

function forEachVertex(parts: readonly BufferGeometry[], visit: (vertex: Vector3) => void): void {
  const vertex = new Vector3();
  for (const part of parts) {
    const positions = part.getAttribute("position");
    for (let index = 0; index < positions.count; index++) {
      visit(vertex.fromBufferAttribute(positions, index));
    }
  }
}

/** In front of the face, below the top of its features: where the eyes and brows are. */
const FACE_ZONE = new Box3(new Vector3(-0.5, -1, 0.3), new Vector3(0.5, HEAD_FEATURES_TOP_Y, 2));

const EAR_BOXES: Box3[] = validEarStyles.flatMap((style) => {
  const box = new Box3().setFromBufferAttribute(
    EAR_STYLE_REGISTRY[style].getGeometry().outer.getAttribute("position") as never,
  );
  const mirrored = new Box3(new Vector3(-box.max.x, box.min.y, box.min.z), new Vector3(-box.min.x, box.max.y, box.max.z));
  return [box, mirrored];
});

describe("pieces worn on the hair", () => {
  test("are head wearables that cover nothing, unlike the hats", () => {
    for (const id of HAIR_ACCESSORY_ITEM_TYPE_IDS) {
      expect(HEAD_WEARABLE_MODELS[id]?.covering).toBeNull();
      expect(HEAD_WEARABLE_MODELS[id]?.top_y).toBe(HAIR_ACCESSORY_TOP_Y[id]);
    }
    for (const id of ["wizard_hat", "straw_hat", "knit_cap", "iron_helmet"] as const) {
      expect(HEAD_WEARABLE_MODELS[id].covering).not.toBeNull();
    }
  });

  describe.each([...HAIR_ACCESSORY_ITEM_TYPE_IDS])("%s", (id) => {
    test.each([...validHairTypes])("on %s hair: outside the head, out of the face and the ears, under its top", (hairStyle) => {
      const parts = accessoryParts(id, hairStyle);
      let top: number = -Infinity;
      forEachVertex(parts, (vertex) => {
        expect(vertex.length()).toBeGreaterThan(HEAD_RADIUS - 0.005);
        if (FACE_ZONE.containsPoint(vertex)) {
          throw new Error(`${id} on ${hairStyle} hair hangs in front of the face at ${vertex.toArray()}`);
        }
        for (const ear of EAR_BOXES) {
          if (ear.containsPoint(vertex)) {
            throw new Error(`${id} on ${hairStyle} hair runs into an ear at ${vertex.toArray()}`);
          }
        }
        top = Math.max(top, vertex.y);
      });
      expect(top).toBeLessThanOrEqual(HAIR_ACCESSORY_TOP_Y[id]);
    });
  });
});

describe("fitting over the hair", () => {
  test("a band sits on the hair beneath it, close over a buzz cut and far out on an afro", () => {
    const reachOf = (style: HairStyle): number => getBandPieceGeometry(HEADBAND, style).boundingSphere!.radius;
    for (const style of ["buzz", "afro"] as const) {
      getBandPieceGeometry(HEADBAND, style).computeBoundingSphere();
    }
    expect(reachOf("afro")).toBeGreaterThan(reachOf("buzz") + 0.2);
  });

  test.each([...validHairTypes])("on %s hair a bow rests on the hair rather than floating over it", (hairStyle) => {
    for (const seat of [hairBowSeat(hairStyle), hairRibbonBowSeat(hairStyle)]) {
      // (round its knot: on spiky hair it rests on the tips of the spikes)
      const below: number = hairReachToward(getHairReachMap(hairStyle), seat.position, 0.14);
      expect(seat.position.length() - below).toBeLessThan(0.2);
      expect(seat.position.length() - below).toBeGreaterThan(0);
    }
  });

  test.each([...validHairTypes])("on %s hair the crown rests on the hair at its front", (hairStyle) => {
    const y: number = princessCrownSeatY(hairStyle);
    const front = new Vector3(0, y, 0.34);
    const map = getHairReachMap(hairStyle);
    // Settled onto the hair right under its band, not floating over what is round it
    expect(front.length()).toBeGreaterThan(hairReachToward(map, front, 0.06) - 0.06);
    expect(front.length()).toBeLessThan(hairReachToward(map, front, 0.15) + 0.12);
  });
});
