"use client";

import type { AnimationClipConfig } from "@/game/character";

// Sunder: the battleaxe hauled up high beside the head, the axeman
// rising and leaning back into it, then brought straight down in front with
// both hands and all their weight — folding at the waist, dropping into a
// deep stance — so the bit bites into the ground ahead; held there, then
// wrenched free. Sign conventions match the other clips (character faces
// +Z).
const axeSunder: AnimationClipConfig<"axe_sunder"> = {
  id: "axe_sunder",
  label: "Sunder",
  duration: 0.85,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Raise: the axe lifted beside the head, rising onto the toes
      time: 0,
      transforms: {
        torso: { rotation: [-0.15, 0.35, 0] },
        armRight: { rotation: [-1.04, -0.25, 1.08] },
        lowerArmRight: { rotation: [-1.21, 0, 0] },
        handRight: { rotation: [1.36, 0.32, -1.56] },
        armLeft: { rotation: [-1.2, 0, -0.35] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
        head: { rotation: [0.1, -0.3, 0] },
        body: { position: [0, 0.04, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
    {
      // The top of the raise: leaning back, the axe as high as it goes
      time: 0.24,
      transforms: {
        torso: { rotation: [-0.22, 0.4, 0] },
        armRight: { rotation: [-1.12, -0.44, 1.06] },
        lowerArmRight: { rotation: [-0.96, 0, 0] },
        handRight: { rotation: [1.3, 0.41, -1.63] },
        armLeft: { rotation: [-1.3, 0, -0.4] },
        lowerArmLeft: { rotation: [-1.25, 0, 0] },
        head: { rotation: [0.14, -0.35, 0] },
        body: { position: [0, 0.05, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
    {
      // The blow: both hands driving the axe down, the bit in the ground
      // ahead, the body folded into a deep stance
      time: 0.36,
      transforms: {
        torso: { rotation: [0.55, 0, 0] },
        armRight: { rotation: [-1.02, -0.52, -0.92] },
        lowerArmRight: { rotation: [-1.09, 0, 0] },
        handRight: { rotation: [-3.11, 0.59, -0.88] },
        armLeft: { rotation: [-1.12, -0.1, 0.87] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
        head: { rotation: [-0.42, 0, 0] },
        body: { position: [0, -0.2, 0] },
        legLeft: { rotation: [-0.85, 0, 0] },
        lowerLegLeft: { rotation: [1.65, 0, 0] },
        legRight: { rotation: [-0.2, 0, 0] },
        lowerLegRight: { rotation: [1.39, 0, 0] },
      },
    },
    {
      // Held in the ground
      time: 0.6,
      transforms: {
        torso: { rotation: [0.57, 0, 0] },
        armRight: { rotation: [-1.01, -0.52, -0.91] },
        lowerArmRight: { rotation: [-1.08, 0, 0] },
        handRight: { rotation: [-3.12, 0.58, -0.88] },
        armLeft: { rotation: [-0.89, -0.44, 0.93] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [-0.44, 0, 0] },
        body: { position: [0, -0.2, 0] },
        legLeft: { rotation: [-0.85, 0, 0] },
        lowerLegLeft: { rotation: [1.65, 0, 0] },
        legRight: { rotation: [-0.2, 0, 0] },
        lowerLegRight: { rotation: [1.39, 0, 0] },
      },
    },
    {
      // Rising out of the stance, the axe coming up out of the ground
      time: 0.72,
      transforms: {
        torso: { rotation: [0.28, 0, 0] },
        armRight: { rotation: [-0.55, -0.65, -0.2] },
        lowerArmRight: { rotation: [-1.39, 0, 0] },
        handRight: { rotation: [2.34, 0.56, -0.41] },
        armLeft: { rotation: [-0.4, 0, 0.1] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        head: { rotation: [-0.2, 0, 0] },
        body: { position: [0, -0.1, 0] },
        legLeft: { rotation: [-0.45, 0, 0] },
        lowerLegLeft: { rotation: [1.13, 0, 0] },
        legRight: { rotation: [-0.1, 0, 0] },
        lowerLegRight: { rotation: [0.92, 0, 0] },
      },
    },
    {
      // Wrenched free and back into the weapon's carry pose, standing
      time: 0.85,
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

export default axeSunder;
