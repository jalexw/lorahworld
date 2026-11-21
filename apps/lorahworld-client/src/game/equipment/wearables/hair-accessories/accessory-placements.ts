import { Quaternion, Vector3 } from "three";
import type { HairStyle } from "@lorahworld/common/player";
import { HEAD_RADIUS } from "@/game/character/CharacterModel/hair-geometry/head-space";
import type { IBowShape } from "../bow/bow-geometry";
import { crownSeatHeight, fitHeadArc, headArcDirection, seatOnHair, type IHeadSeat } from "./accessory-seats";
import { HAIR_RIBBON } from "./band-pieces";
import { CROWN_RADIUS, CROWN_SINK } from "./crown-geometry";
import { TIARA } from "./tiara-geometry";

/**
 * Where each piece worn on the hair goes on a hair style, in head space —
 * pure, so the models (`*Model.tsx`) and the fit tests place them alike.
 */

/** The big hair bow: tied on the back of the head a little above its middle, where a ponytail is tied off. */
export const HAIR_BOW: IBowShape = { span: 1, loopHeight: 0.38, thickness: 0.17, tailLength: 0.52, perk: 0.24 };
const HAIR_BOW_DIRECTION: Vector3 = new Vector3(0, Math.cos(1.05), -Math.sin(1.05));
const HAIR_BOW_SPREAD: number = 0.16;
/** Half the bow's depth and a little: its back clears the hair it is tied on. */
const HAIR_BOW_CLEARANCE: number = 0.105;

export function hairBowSeat(hairStyle: HairStyle): IHeadSeat {
  return seatOnHair(hairStyle, HAIR_BOW_DIRECTION, HAIR_BOW_SPREAD, HAIR_BOW_CLEARANCE);
}

/** The ribbon's bow: high over the left ear, along the ribbon, its short tails clear of the ear. */
export const HAIR_RIBBON_BOW: IBowShape = { span: 0.46, loopHeight: 0.19, thickness: 0.085, tailLength: 0.26, perk: 0.22 };
const HAIR_RIBBON_BOW_AT: number = -0.6;

export function hairRibbonBowSeat(hairStyle: HairStyle): IHeadSeat {
  return seatOnHair(hairStyle, headArcDirection(HAIR_RIBBON.arc, HAIR_RIBBON_BOW_AT), 0.22, 0.06);
}

/** How far the tiara's ornament leans back from upright, following the head. */
const TIARA_ORNAMENT_LEAN: number = 0.25;

/** The tiara's ornament: standing on the middle of its band, leaning back a little. */
export function tiaraOrnamentSeat(hairStyle: HairStyle): IHeadSeat {
  const points: Vector3[] = fitHeadArc(TIARA.arc, hairStyle);
  return {
    position: points[Math.floor(points.length / 2)]!.clone(),
    quaternion: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -TIARA_ORNAMENT_LEAN),
  };
}

/**
 * How high the crown's base sits: level on the hair round its front and
 * sides, settled into it a little — but never into the scalp of a bald head.
 */
export function princessCrownSeatY(hairStyle: HairStyle): number {
  const onScalp: number = Math.sqrt(HEAD_RADIUS * HEAD_RADIUS - CROWN_RADIUS * CROWN_RADIUS) + 0.005;
  return Math.max(onScalp, crownSeatHeight(hairStyle, CROWN_RADIUS) - CROWN_SINK);
}
