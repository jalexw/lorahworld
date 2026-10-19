"use client";

import type { AnimationClipConfig } from "@/game/character";

// Earthshaker: a crouch, a leap — the whole body (`body`) rising off the
// ground with the axe hauled up beside the head and the knees tucked — and
// a landing that drives the axe down into the ground in front with both
// hands, deep in a crouch; held while the shock spreads, then the axeman
// rises. Sign conventions match the other clips (character faces +Z).
const axeEarthshaker: AnimationClipConfig<"axe_earthshaker"> = {
  id: "axe_earthshaker",
  label: "Earthshaker",
  duration: 1,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Crouch to spring, the axe swung low and back
      time: 0,
      transforms: {
        torso: { rotation: [0.3, 0.2, 0] },
        armRight: { rotation: [1.18, 0.04, 0.35] },
        lowerArmRight: { rotation: [-1.47, 0, 0] },
        handRight: { rotation: [-1.84, 0.26, 0] },
        armLeft: { rotation: [0.7, 0, 0.2] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        head: { rotation: [-0.25, -0.15, 0] },
        body: { position: [0, -0.15, 0] },
        legLeft: { rotation: [-0.7, 0, 0] },
        lowerLegLeft: { rotation: [1.42, 0, 0] },
        legRight: { rotation: [-0.7, 0, 0] },
        lowerLegRight: { rotation: [1.42, 0, 0] },
      },
    },
    {
      // Launch: springing up, the axe hauled up beside the head
      time: 0.14,
      transforms: {
        torso: { rotation: [-0.1, 0.3, 0] },
        armRight: { rotation: [-1.08, -0.12, 1.16] },
        lowerArmRight: { rotation: [-1.31, 0, 0] },
        handRight: { rotation: [1.39, 0.32, -1.61] },
        armLeft: { rotation: [-1.2, 0, -0.3] },
        lowerArmLeft: { rotation: [-1.1, 0, 0] },
        head: { rotation: [0.05, -0.25, 0] },
        body: { position: [0, 0.3, 0] },
        legLeft: { rotation: [0.1, 0, 0] },
        lowerLegLeft: { rotation: [0.2, 0, 0] },
        legRight: { rotation: [0.15, 0, 0] },
        lowerLegRight: { rotation: [0.25, 0, 0] },
      },
    },
    {
      // The top of the leap, knees tucked, the axe as high as it goes
      time: 0.28,
      transforms: {
        torso: { rotation: [-0.18, 0.35, 0] },
        armRight: { rotation: [-1.11, -0.32, 1.16] },
        lowerArmRight: { rotation: [-1.09, 0, 0] },
        handRight: { rotation: [1.36, 0.39, -1.68] },
        armLeft: { rotation: [-1.3, 0, -0.4] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
        head: { rotation: [0.1, -0.3, 0] },
        body: { position: [0, 0.5, 0] },
        legLeft: { rotation: [-0.9, 0, 0] },
        lowerLegLeft: { rotation: [1.4, 0, 0] },
        legRight: { rotation: [-0.6, 0, 0] },
        lowerLegRight: { rotation: [1.3, 0, 0] },
      },
    },
    {
      // The landing: the axe driven into the ground in front with both hands,
      // deep in a crouch
      time: 0.4,
      transforms: {
        torso: { rotation: [0.6, 0, 0] },
        armRight: { rotation: [-1.01, -0.53, -0.9] },
        lowerArmRight: { rotation: [-1.05, 0, 0] },
        handRight: { rotation: [-3.14, 0.56, -0.89] },
        armLeft: { rotation: [-0.9, -0.43, 0.92] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [-0.48, 0, 0] },
        body: { position: [0, -0.26, 0] },
        legLeft: { rotation: [-0.95, 0, 0] },
        lowerLegLeft: { rotation: [1.9, 0, 0] },
        legRight: { rotation: [-0.45, 0, 0] },
        lowerLegRight: { rotation: [1.76, 0, 0] },
      },
    },
    {
      // Held in the ground while the shock spreads
      time: 0.7,
      transforms: {
        torso: { rotation: [0.6, 0, 0] },
        armRight: { rotation: [-1.01, -0.53, -0.9] },
        lowerArmRight: { rotation: [-1.05, 0, 0] },
        handRight: { rotation: [-3.14, 0.56, -0.89] },
        armLeft: { rotation: [-0.9, -0.43, 0.92] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [-0.48, 0, 0] },
        body: { position: [0, -0.26, 0] },
        legLeft: { rotation: [-0.95, 0, 0] },
        lowerLegLeft: { rotation: [1.9, 0, 0] },
        legRight: { rotation: [-0.45, 0, 0] },
        lowerLegRight: { rotation: [1.76, 0, 0] },
      },
    },
    {
      // Rising out of the crouch, the axe wrenched up out of the ground
      time: 0.85,
      transforms: {
        torso: { rotation: [0.3, 0, 0] },
        armRight: { rotation: [-0.54, -0.66, -0.19] },
        lowerArmRight: { rotation: [-1.43, 0, 0] },
        handRight: { rotation: [2.35, 0.57, -0.41] },
        armLeft: { rotation: [-0.4, 0, 0.1] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        head: { rotation: [-0.22, 0, 0] },
        body: { position: [0, -0.13, 0] },
        legLeft: { rotation: [-0.5, 0, 0] },
        lowerLegLeft: { rotation: [1.29, 0, 0] },
        legRight: { rotation: [-0.22, 0, 0] },
        lowerLegRight: { rotation: [1.14, 0, 0] },
      },
    },
    {
      // Rise back into the weapon's carry pose
      time: 1,
      transforms: {
        torso: { rotation: [0.02, 0, 0] },
        armRight: { rotation: [-0.5, 0, 0] },
        lowerArmRight: { rotation: [-1, 0, 0] },
        handRight: { rotation: [1.5, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        head: { rotation: [0, 0, 0] },
        body: { position: [0, 0, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
  ],
};

export default axeEarthshaker;
