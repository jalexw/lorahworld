// emote-poses.ts
//
// The poses the emote clips share: the arms hanging relaxed (the idle
// clip's, so an emote eases out of and back into standing), and the rest of
// the body at rest. Sign conventions are the other clips' (the character
// faces +Z): negative rotation.x swings a limb forward; `armRight` is the
// weapon arm, on the +X side — positive rotation.z raises it out to the
// side — and `armLeft` mirrors it (negative z raises it); a lower arm's
// negative rotation.x bends the elbow. The waves and points are the free
// (left) hand's, so whatever the right hand holds stays carried.

type Rotation = [number, number, number];

export const REST_ARM_LEFT: Rotation = [0.05, 0, 0.02];
export const REST_ARM_RIGHT: Rotation = [0.05, 0, -0.02];
export const REST_LOWER_ARM: Rotation = [-0.12, 0, 0];

/** Every part a whole-body emote moves, at rest — its first and last keyframe. */
export const STANDING_REST = {
  body: { position: [0, 0, 0] as [number, number, number], rotation: [0, 0, 0] as Rotation },
  torso: { position: [0, 0, 0] as [number, number, number], rotation: [0.02, 0, 0] as Rotation },
  head: { rotation: [0, 0, 0] as Rotation },
  armLeft: { rotation: REST_ARM_LEFT },
  armRight: { rotation: REST_ARM_RIGHT },
  lowerArmLeft: { rotation: REST_LOWER_ARM },
  lowerArmRight: { rotation: REST_LOWER_ARM },
  legLeft: { position: [0, 0, 0] as [number, number, number], rotation: [0, 0, 0] as Rotation },
  legRight: { position: [0, 0, 0] as [number, number, number], rotation: [0, 0, 0] as Rotation },
  lowerLegLeft: { rotation: [0.03, 0, 0] as Rotation },
  lowerLegRight: { rotation: [0.03, 0, 0] as Rotation },
  footLeft: { rotation: [0, 0, 0] as Rotation },
  footRight: { rotation: [0, 0, 0] as Rotation },
};

/** The upper body at rest: what an upper-body emote starts and ends on. */
export const UPPER_BODY_REST = {
  torso: { rotation: [0.02, 0, 0] as Rotation },
  head: { rotation: [0, 0, 0] as Rotation },
  armLeft: { rotation: REST_ARM_LEFT },
  armRight: { rotation: REST_ARM_RIGHT },
  lowerArmLeft: { rotation: REST_LOWER_ARM },
  lowerArmRight: { rotation: REST_LOWER_ARM },
};
