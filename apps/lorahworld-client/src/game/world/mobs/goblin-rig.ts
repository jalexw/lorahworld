import { Euler, Vector3 } from "three";
import { GOBLIN_APPEARANCE } from "@lorahworld/common/Combat";
import {
  createPlayerModelShape,
  getCharacterHeightScale,
} from "@lorahworld/common/player";

/**
 * Where a goblin's horns grow and how far its overhead health bar has to
 * float to clear them — pure numbers, so they can be tested without a scene.
 *
 * Horns are authored in *head space*, like hair: the head is a sphere of
 * radius {@link GOBLIN_HEAD_RADIUS} at the origin, +z is the face, and the
 * `Head` component scales the whole space by the appearance's `headScale`.
 */

/** Radius of the rig's head sphere (see `Head.tsx`). */
export const GOBLIN_HEAD_RADIUS = 0.7 as const satisfies number;

/** Length of each horn from its buried base to its tip. */
export const GOBLIN_HORN_LENGTH = 0.42 as const satisfies number;

/** Radius of a horn where it leaves the skull. */
export const GOBLIN_HORN_BASE_RADIUS = 0.1 as const satisfies number;

/** How far each horn leans out to its side of the head. */
const HORN_SPLAY_RADIANS = 0.5 as const satisfies number;

/** How far each horn sweeps back from vertical (negative = toward the nape). */
const HORN_SWEEP_RADIANS = -0.35 as const satisfies number;

/** How deep a horn's base is buried in the skull, so no open rim shows. */
const HORN_SINK = 0.06 as const satisfies number;

/** Gap between the tips of the horns and the health bar above them. */
const HEALTH_BAR_CLEARANCE = 0.25 as const satisfies number;

export interface IGoblinHornPlacement {
  /** Centre of the horn's cone, in head space. */
  readonly position: readonly [number, number, number];
  /** Euler rotation turning the cone's +y axis into the horn's direction. */
  readonly rotation: readonly [number, number, number];
  /** The tip of the horn, in head space. */
  readonly tip: readonly [number, number, number];
}

/**
 * Lay out one horn: point the cone out and back from the top of the skull,
 * bury its base just under the surface and grow it out along that direction.
 *
 * @param side - -1 for the goblin's left horn, +1 for its right
 */
export function getGoblinHornPlacement(side: -1 | 1): IGoblinHornPlacement {
  const rotation = new Euler(HORN_SWEEP_RADIANS, 0, -side * HORN_SPLAY_RADIANS);
  const axis = new Vector3(0, 1, 0).applyEuler(rotation);
  const base = axis.clone().multiplyScalar(GOBLIN_HEAD_RADIUS - HORN_SINK);
  const centre = base
    .clone()
    .addScaledVector(axis, GOBLIN_HORN_LENGTH / 2);
  const tip = base.clone().addScaledVector(axis, GOBLIN_HORN_LENGTH);
  return {
    position: [centre.x, centre.y, centre.z],
    rotation: [rotation.x, rotation.y, rotation.z],
    tip: [tip.x, tip.y, tip.z],
  };
}

export const GOBLIN_HORN_PLACEMENTS: readonly IGoblinHornPlacement[] = [
  getGoblinHornPlacement(-1),
  getGoblinHornPlacement(1),
];

/** The highest point of a goblin's horns, in head space. */
export const GOBLIN_HORN_TIP_Y: number = Math.max(
  ...GOBLIN_HORN_PLACEMENTS.map((placement) => placement.tip[1]),
);

/**
 * How high above a goblin's feet its health bar floats: the head joint of
 * the rig plus the horn tips (scaled by the head scale), all scaled by the
 * goblin's height, plus a little clearance — the same measurement a
 * player's overhead bar takes from the rendered rig, done arithmetically
 * because a goblin's look never changes.
 */
export const GOBLIN_HEALTH_BAR_HEIGHT: number = (() => {
  const shape = createPlayerModelShape(GOBLIN_APPEARANCE);
  return (
    (shape.head.y +
      shape.rig.head.scale * GOBLIN_APPEARANCE.headScale * GOBLIN_HORN_TIP_Y) *
      getCharacterHeightScale(GOBLIN_APPEARANCE) +
    HEALTH_BAR_CLEARANCE
  );
})();
