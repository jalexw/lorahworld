"use client";

import type { AnimationClipConfig } from "@/game/character";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";

// Sign conventions match the running clip (the character faces +Z in model
// space):
// - legs/arms pivot at hip/shoulder: negative rotation.x swings forward
// - lower legs pivot at the knee: positive rotation.x bends the knee back
// - lower arms pivot at the elbow: negative rotation.x bends the elbow forward
// - torso: positive rotation.x leans forward; rotation.y counter-twists the
//   shoulders against the hips
//
// The all-out version of the jog (`running`): a quicker cycle, a deep
// forward lean with the head lifted to keep looking ahead, the knee driven
// up high and the heel kicked up behind, arms pumping hard with tight
// elbows, and a longer flight phase. Like every locomotion clip it starts
// with the left foot planted in front, so a jog breaking into a sprint keeps
// its step.
const sprinting: AnimationClipConfig<"sprinting"> = {
  id: "sprinting",
  label: "Sprinting",
  duration: 0.44,
  loop: true,
  groundSpeed: WALK_SPEED * SPRINT_SPEED_MULTIPLIER,
  keyframes: [
    {
      // Left foot strikes in front and absorbs; right leg trails behind
      time: 0,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [-0.85, 0, 0] },
        lowerLegLeft: { rotation: [0.5, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0.65, 0, 0] },
        lowerLegRight: { rotation: [0.95, 0, 0] },
        armLeft: { rotation: [0.95, 0, 0.12] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
        armRight: { rotation: [-1.05, 0, -0.12] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        torso: { position: [0, -0.04, 0], rotation: [0.36, -0.12, 0] },
        head: { rotation: [-0.28, 0, 0] },
      },
    },
    {
      // Flight: right knee drives up high, left heel kicks up behind
      time: 0.11,
      transforms: {
        legLeft: { position: [0, 0.13, 0], rotation: [0.75, 0, 0] },
        lowerLegLeft: { rotation: [1.45, 0, 0] },
        legRight: { position: [0, 0.13, 0], rotation: [-1.3, 0, 0] },
        lowerLegRight: { rotation: [1.0, 0, 0] },
        armLeft: { rotation: [0, 0, 0.12] },
        lowerArmLeft: { rotation: [-1.55, 0, 0] },
        armRight: { rotation: [0, 0, -0.12] },
        lowerArmRight: { rotation: [-1.55, 0, 0] },
        torso: { position: [0, 0.13, 0], rotation: [0.33, 0, 0] },
        head: { rotation: [-0.25, 0, 0] },
      },
    },
    {
      // Right foot strikes in front and absorbs; left leg trails behind
      time: 0.22,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [0.65, 0, 0] },
        lowerLegLeft: { rotation: [0.95, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [-0.85, 0, 0] },
        lowerLegRight: { rotation: [0.5, 0, 0] },
        armLeft: { rotation: [-1.05, 0, 0.12] },
        lowerArmLeft: { rotation: [-1.6, 0, 0] },
        armRight: { rotation: [0.95, 0, -0.12] },
        lowerArmRight: { rotation: [-1.2, 0, 0] },
        torso: { position: [0, -0.04, 0], rotation: [0.36, 0.12, 0] },
        head: { rotation: [-0.28, 0, 0] },
      },
    },
    {
      // Flight: left knee drives up high, right heel kicks up behind
      time: 0.33,
      transforms: {
        legLeft: { position: [0, 0.13, 0], rotation: [-1.3, 0, 0] },
        lowerLegLeft: { rotation: [1.0, 0, 0] },
        legRight: { position: [0, 0.13, 0], rotation: [0.75, 0, 0] },
        lowerLegRight: { rotation: [1.45, 0, 0] },
        armLeft: { rotation: [0, 0, 0.12] },
        lowerArmLeft: { rotation: [-1.55, 0, 0] },
        armRight: { rotation: [0, 0, -0.12] },
        lowerArmRight: { rotation: [-1.55, 0, 0] },
        torso: { position: [0, 0.13, 0], rotation: [0.33, 0, 0] },
        head: { rotation: [-0.25, 0, 0] },
      },
    },
    {
      // Wrap back to the starting pose for a seamless loop
      time: 0.44,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [-0.85, 0, 0] },
        lowerLegLeft: { rotation: [0.5, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0.65, 0, 0] },
        lowerLegRight: { rotation: [0.95, 0, 0] },
        armLeft: { rotation: [0.95, 0, 0.12] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
        armRight: { rotation: [-1.05, 0, -0.12] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        torso: { position: [0, -0.04, 0], rotation: [0.36, -0.12, 0] },
        head: { rotation: [-0.28, 0, 0] },
      },
    },
  ],
};

export default sprinting;
