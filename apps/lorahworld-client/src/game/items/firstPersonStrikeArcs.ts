// firstPersonStrikeArcs.ts
//
// The first-person view model's arc for each of the sword's and the
// battleaxe's strikes, as keyframes of an offset from the hand's rest pose
// — the same moves as the third-person clips, seen from behind the eyes: a
// slash cutting down across the view, a thrust driven at the crosshair, a
// chop raised high and brought down, the whirlwind's blade sweeping across
// and away and coming back round, the axe's heavy cleave, its flat sweep
// and its leaping slam. Pure (camera-local space, see
// `firstPersonHeldItemPose`), so the arcs are unit tested.

/** The view model's strike arcs (members of `FirstPersonActionKind`). */
export type FirstPersonStrikeArcKind =
  | "slash"
  | "thrust"
  | "chop"
  | "spin"
  | "cleave"
  | "sweep"
  | "slam";

type Triple = readonly [number, number, number];

/** One key of an arc: the offset from rest at a point of the strike's progress. */
interface IStrikeArcKey {
  /** 0 to 1 through the strike. */
  readonly at: number;
  /** Camera-local position offset (x right, y up, z toward the camera). */
  readonly position: Triple;
  /** Rotation offset (x tips the item forward when negative, z rolls it left when positive). */
  readonly rotation: Triple;
}

const REST: Triple = [0, 0, 0];

/**
 * Each arc, for the right hand (the left mirrors it). Every arc starts and
 * ends at rest; the keys between are eased through with a smoothstep.
 */
export const FIRST_PERSON_STRIKE_ARCS: Record<FirstPersonStrikeArcKind, readonly IStrikeArcKey[]> = {
  // Up and to the right, then cut down and across to the low left
  slash: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.2, position: [0.06, 0.12, 0.04], rotation: [0.35, -0.15, -0.55] },
    { at: 0.38, position: [-0.22, -0.06, -0.2], rotation: [-0.75, 0.35, 0.75] },
    { at: 0.55, position: [-0.32, -0.18, -0.12], rotation: [-1.0, 0.4, 1.0] },
    { at: 1, position: REST, rotation: REST },
  ],
  // Drawn back with the point levelled at the crosshair, then driven at it
  thrust: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.2, position: [0.04, -0.02, 0.14], rotation: [-0.6, 0.12, 0] },
    { at: 0.32, position: [-0.2, 0.1, -0.42], rotation: [-0.85, 0.2, 0] },
    { at: 0.56, position: [-0.2, 0.09, -0.4], rotation: [-0.85, 0.2, 0] },
    { at: 1, position: REST, rotation: REST },
  ],
  // Raised high, held, then brought straight down and held where it lands
  chop: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.14, position: [0.05, 0.22, 0.12], rotation: [0.75, -0.1, -0.15] },
    { at: 0.3, position: [0.06, 0.28, 0.14], rotation: [0.9, -0.1, -0.15] },
    { at: 0.45, position: [-0.12, -0.22, -0.18], rotation: [-1.4, 0.15, 0.1] },
    { at: 0.68, position: [-0.12, -0.24, -0.16], rotation: [-1.45, 0.15, 0.1] },
    { at: 1, position: REST, rotation: REST },
  ],
  // Coiled right, the blade swept flat across the view and away to the
  // left as the body turns, round under the view, and back in from the
  // right as the turn comes full circle
  spin: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.15, position: [0.15, 0, 0.05], rotation: [-1.2, -0.6, 0] },
    { at: 0.4, position: [-0.75, 0.02, -0.25], rotation: [-1.3, 0.9, 0] },
    { at: 0.5, position: [-1.1, -0.5, -0.1], rotation: [-1.3, 1.0, 0] },
    { at: 0.65, position: [0.9, -0.6, -0.1], rotation: [-1.3, -0.8, 0] },
    { at: 0.8, position: [0.3, -0.05, -0.15], rotation: [-1.2, -0.3, 0] },
    { at: 1, position: REST, rotation: REST },
  ],
  // The slash's heavier cousin: hauled higher, chopped deeper
  cleave: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.22, position: [0.08, 0.18, 0.08], rotation: [0.55, -0.15, -0.5] },
    { at: 0.44, position: [-0.2, -0.2, -0.2], rotation: [-1.2, 0.3, 0.6] },
    { at: 0.62, position: [-0.3, -0.3, -0.12], rotation: [-1.35, 0.35, 0.75] },
    { at: 1, position: REST, rotation: REST },
  ],
  // Wound back right, then swept flat across the front to the far left
  sweep: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.15, position: [0.18, -0.05, 0.05], rotation: [-1.1, -0.7, 0] },
    { at: 0.32, position: [-0.15, -0.04, -0.3], rotation: [-1.3, 0.2, 0] },
    { at: 0.5, position: [-0.6, -0.06, -0.15], rotation: [-1.25, 0.9, 0] },
    { at: 1, position: REST, rotation: REST },
  ],
  // Hauled up through the leap, then slammed down into the ground and held
  slam: [
    { at: 0, position: REST, rotation: REST },
    { at: 0.14, position: [0.04, 0.3, 0.12], rotation: [0.85, -0.1, -0.1] },
    { at: 0.28, position: [0.05, 0.35, 0.14], rotation: [0.95, -0.1, -0.1] },
    { at: 0.4, position: [-0.1, -0.35, -0.15], rotation: [-1.5, 0.1, 0.05] },
    { at: 0.7, position: [-0.1, -0.35, -0.15], rotation: [-1.5, 0.1, 0.05] },
    { at: 1, position: REST, rotation: REST },
  ],
};

export interface IStrikeArcOffset {
  position: [number, number, number];
  rotation: [number, number, number];
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * The offset from rest of a strike's arc at `progress` (0–1), for the hand
 * `mirror` says (1 the right hand, -1 the left: screen-x and the yaw and
 * roll flip).
 */
export function getFirstPersonStrikeArcOffset(
  kind: FirstPersonStrikeArcKind,
  progress: number,
  mirror: 1 | -1,
): IStrikeArcOffset {
  const keys = FIRST_PERSON_STRIKE_ARCS[kind];
  const p: number = Math.min(1, Math.max(0, progress));
  let index: number = 0;
  while (index < keys.length - 2 && keys[index + 1]!.at <= p) {
    index++;
  }
  const from = keys[index]!;
  const to = keys[index + 1]!;
  const span: number = to.at - from.at;
  const t: number = smoothstep(span > 0 ? Math.min(1, (p - from.at) / span) : 1);
  const position = (axis: number): number =>
    from.position[axis]! + (to.position[axis]! - from.position[axis]!) * t;
  const rotation = (axis: number): number =>
    from.rotation[axis]! + (to.rotation[axis]! - from.rotation[axis]!) * t;
  return {
    position: [position(0) * mirror, position(1), position(2)],
    rotation: [rotation(0), rotation(1) * mirror, rotation(2) * mirror],
  };
}
