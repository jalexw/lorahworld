"use client";

import type { AnimationClipConfig } from "@/game/character";

/**
 * The ground speed this stride is drawn for (world units per second). A
 * player moving normally jogs (see `running`), so the walk shows at the
 * slower speeds in between — setting off, coasting to a stop, a mob
 * ambling about — played slower or quicker around this (see
 * `locomotion-playback.ts`).
 */
const WALK_GROUND_SPEED = 2.5;

// Sign conventions (the character faces +Z in model space):
// - legs/arms pivot at hip/shoulder: negative rotation.x swings forward
// - lower legs pivot at the knee: positive rotation.x bends the knee back
// - lower arms pivot at the elbow: negative rotation.x bends the elbow forward
// - torso: positive rotation.x leans forward; rotation.y counter-twists the
//   shoulders against the hips; position.y bobs (lowest at foot contact,
//   highest mid-stride)
const walking: AnimationClipConfig<"walking"> = {
  id: 'walking',
  label: "Walking",
  duration: 0.7,
  loop: true,
  groundSpeed: WALK_GROUND_SPEED,
  keyframes: [
    {
      // Left foot plants in front, right leg pushes off behind
      time: 0,
      transforms: {
        legLeft: { rotation: [-0.55, 0, 0] },
        lowerLegLeft: { rotation: [0.1, 0, 0] },
        legRight: { rotation: [0.4, 0, 0] },
        lowerLegRight: { rotation: [0.45, 0, 0] },
        armLeft: { rotation: [0.45, 0, 0.05] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
        armRight: { rotation: [-0.45, 0, -0.05] },
        lowerArmRight: { rotation: [-0.35, 0, 0] },
        torso: { position: [0, 0.015, 0], rotation: [0.06, -0.06, 0] },
        head: { rotation: [-0.05, 0, 0] }
      }
    },
    {
      // Passing: weight over the left leg, right leg swings through
      time: 0.175,
      transforms: {
        legLeft: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.05, 0, 0] },
        legRight: { rotation: [-0.15, 0, 0] },
        lowerLegRight: { rotation: [0.9, 0, 0] },
        armLeft: { rotation: [0, 0, 0.05] },
        lowerArmLeft: { rotation: [-0.25, 0, 0] },
        armRight: { rotation: [0, 0, -0.05] },
        lowerArmRight: { rotation: [-0.25, 0, 0] },
        torso: { position: [0, 0.05, 0], rotation: [0.06, 0, 0] },
        head: { rotation: [-0.05, 0, 0] }
      }
    },
    {
      // Right foot plants in front, left leg pushes off behind
      time: 0.35,
      transforms: {
        legLeft: { rotation: [0.4, 0, 0] },
        lowerLegLeft: { rotation: [0.45, 0, 0] },
        legRight: { rotation: [-0.55, 0, 0] },
        lowerLegRight: { rotation: [0.1, 0, 0] },
        armLeft: { rotation: [-0.45, 0, 0.05] },
        lowerArmLeft: { rotation: [-0.35, 0, 0] },
        armRight: { rotation: [0.45, 0, -0.05] },
        lowerArmRight: { rotation: [-0.15, 0, 0] },
        torso: { position: [0, 0.015, 0], rotation: [0.06, 0.06, 0] },
        head: { rotation: [-0.05, 0, 0] }
      }
    },
    {
      // Passing: weight over the right leg, left leg swings through
      time: 0.525,
      transforms: {
        legLeft: { rotation: [-0.15, 0, 0] },
        lowerLegLeft: { rotation: [0.9, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegRight: { rotation: [0.05, 0, 0] },
        armLeft: { rotation: [0, 0, 0.05] },
        lowerArmLeft: { rotation: [-0.25, 0, 0] },
        armRight: { rotation: [0, 0, -0.05] },
        lowerArmRight: { rotation: [-0.25, 0, 0] },
        torso: { position: [0, 0.05, 0], rotation: [0.06, 0, 0] },
        head: { rotation: [-0.05, 0, 0] }
      }
    },
    {
      // Wrap back to the starting pose for a seamless loop
      time: 0.7,
      transforms: {
        legLeft: { rotation: [-0.55, 0, 0] },
        lowerLegLeft: { rotation: [0.1, 0, 0] },
        legRight: { rotation: [0.4, 0, 0] },
        lowerLegRight: { rotation: [0.45, 0, 0] },
        armLeft: { rotation: [0.45, 0, 0.05] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
        armRight: { rotation: [-0.45, 0, -0.05] },
        lowerArmRight: { rotation: [-0.35, 0, 0] },
        torso: { position: [0, 0.015, 0], rotation: [0.06, -0.06, 0] },
        head: { rotation: [-0.05, 0, 0] }
      }
    }
  ]
}

export default walking;
