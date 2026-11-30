import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import type { V3 } from "./swim-poses";

// Treading water: afloat and upright, the waterline at the neck (the
// physics floats a swimmer there, so the body itself stays where it
// stands), the legs pedalling slow circles under the surface and the
// hands sculling out to the sides, the head bobbing gently with the
// strokes. The counterpart of `idle` for a swimmer.

const DURATION = 1.6;

function pose(
  time: number,
  bob: number,
  sculling: number,
  left: { thigh: number; shin: number },
  right: { thigh: number; shin: number },
): AnimationClipConfig["keyframes"][number] {
  return {
    time,
    transforms: {
      body: { position: [0, 0, 0] as V3, rotation: [0.1, 0, 0] as V3 },
      torso: { position: [0, bob, 0] as V3, rotation: [0.04, 0, 0] as V3 },
      head: { rotation: [-0.08, 0, 0] as V3 },
      // Out to the sides just under the surface, sweeping fore and aft
      armLeft: { rotation: [-0.35 - sculling, 0, -0.85] as V3 },
      armRight: { rotation: [-0.35 + sculling, 0, 0.85] as V3 },
      lowerArmLeft: { rotation: [-0.7 + sculling, 0, 0] as V3 },
      lowerArmRight: { rotation: [-0.7 - sculling, 0, 0] as V3 },
      legLeft: { position: [0, 0, 0] as V3, rotation: [left.thigh, 0, 0] as V3 },
      legRight: { position: [0, 0, 0] as V3, rotation: [right.thigh, 0, 0] as V3 },
      lowerLegLeft: { rotation: [left.shin, 0, 0] as V3 },
      lowerLegRight: { rotation: [right.shin, 0, 0] as V3 },
      footLeft: { rotation: [0.45, 0, 0] as V3 },
      footRight: { rotation: [0.45, 0, 0] as V3 },
    },
  };
}

const UP = { thigh: -0.85, shin: 1.35 };
const DOWN = { thigh: -0.2, shin: 0.45 };
const MID_A = { thigh: -0.6, shin: 0.6 };
const MID_B = { thigh: -0.45, shin: 1.2 };

const treadingWater: AnimationClipConfig<"treading_water"> = {
  id: "treading_water",
  label: "Treading Water",
  duration: DURATION,
  loop: true,
  carriesHeldItem: false,
  keyframes: [
    pose(0, 0, 0.25, UP, DOWN),
    pose(0.4, 0.04, 0, MID_A, MID_B),
    pose(0.8, 0, -0.25, DOWN, UP),
    pose(1.2, 0.04, 0, MID_B, MID_A),
    pose(DURATION, 0, 0.25, UP, DOWN),
  ],
};

export default treadingWater;
