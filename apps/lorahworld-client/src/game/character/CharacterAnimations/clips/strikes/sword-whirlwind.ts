"use client";

import type { AnimationClipConfig } from "@/game/character";

// Whirlwind: coiled to the right, then one full turn to the left on the
// spot — the whole body (`body`) spinning a quarter turn per keyframe so
// the rotation never takes a shortcut — with the sword arm flung out and
// the blade level, the left arm out for balance; then the swordsman
// settles back facing where they began. Sign conventions match the other
// clips (character faces +Z; a negative `body` rotation.y turns left).
const swordWhirlwind: AnimationClipConfig<"sword_whirlwind"> = {
  id: "sword_whirlwind",
  label: "Whirlwind",
  duration: 0.75,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Coil: turned to the right, the blade drawn back low on the right
      time: 0,
      transforms: {
        torso: { rotation: [0.08, 0.3, 0] },
        armRight: { rotation: [1.02, 0.51, 0.28] },
        lowerArmRight: { rotation: [-2.05, 0, 0] },
        handRight: { rotation: [-1.15, 1.06, -0.35] },
        armLeft: { rotation: [-0.7, 0, 0.3] },
        lowerArmLeft: { rotation: [-0.8, 0, 0] },
        head: { rotation: [0, -0.3, 0] },
        body: { position: [0, -0.05, 0], rotation: [0, 0.5, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.79, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.79, 0, 0] },
      },
    },
    {
      // Unwinding: the arm flung out, the blade level and leading
      time: 0.12,
      transforms: {
        torso: { rotation: [0.1, -0.1, 0] },
        armRight: { rotation: [-1.14, 0.76, 0.99] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        handRight: { rotation: [1.64, 0.56, 2.34] },
        armLeft: { rotation: [0, 0, -1] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        head: { rotation: [0, 0.1, 0] },
        body: { position: [0, -0.06, 0], rotation: [0, 0, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] },
      },
    },
    {
      // A quarter turn
      time: 0.24,
      transforms: {
        torso: { rotation: [0.1, -0.1, 0] },
        armRight: { rotation: [-1.14, 0.76, 0.99] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        handRight: { rotation: [1.64, 0.56, 2.34] },
        armLeft: { rotation: [0, 0, -1] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        head: { rotation: [0, 0.1, 0] },
        body: { position: [0, -0.06, 0], rotation: [0, -1.57, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] },
      },
    },
    {
      // Half way round, facing back the way they came
      time: 0.36,
      transforms: {
        torso: { rotation: [0.1, -0.1, 0] },
        armRight: { rotation: [-1.14, 0.76, 0.99] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        handRight: { rotation: [1.64, 0.56, 2.34] },
        armLeft: { rotation: [0, 0, -1] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        head: { rotation: [0, 0.1, 0] },
        body: { position: [0, -0.06, 0], rotation: [0, -3.14, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] },
      },
    },
    {
      // Three quarters
      time: 0.48,
      transforms: {
        torso: { rotation: [0.1, -0.1, 0] },
        armRight: { rotation: [-1.14, 0.76, 0.99] },
        lowerArmRight: { rotation: [-1.6, 0, 0] },
        handRight: { rotation: [1.64, 0.56, 2.34] },
        armLeft: { rotation: [0, 0, -1] },
        lowerArmLeft: { rotation: [-0.3, 0, 0] },
        head: { rotation: [0, 0.1, 0] },
        body: { position: [0, -0.06, 0], rotation: [0, -4.71, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] },
      },
    },
    {
      // The full turn, the blade sweeping on past the front
      time: 0.6,
      transforms: {
        torso: { rotation: [0.08, -0.25, 0] },
        armRight: { rotation: [-0.42, 0.13, 0.14] },
        lowerArmRight: { rotation: [-2, 0, 0] },
        handRight: { rotation: [1.4, -0.19, -3.13] },
        armLeft: { rotation: [-0.2, 0, -0.6] },
        lowerArmLeft: { rotation: [-0.4, 0, 0] },
        head: { rotation: [0, 0.2, 0] },
        body: { position: [0, -0.04, 0], rotation: [0, -6.28, 0] },
        legLeft: { rotation: [-0.3, 0, 0] },
        lowerLegLeft: { rotation: [0.71, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        lowerLegRight: { rotation: [0.71, 0, 0] },
      },
    },
    {
      // Settle into the weapon's carry pose, facing the front again
      time: 0.75,
      transforms: {
        torso: { rotation: [0.02, 0, 0] },
        armRight: { rotation: [-0.5, 0, 0] },
        lowerArmRight: { rotation: [-1, 0, 0] },
        handRight: { rotation: [1.5, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        head: { rotation: [0, 0, 0] },
        body: { position: [0, 0, 0], rotation: [0, -6.28, 0] },
        legLeft: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
  ],
};

export default swordWhirlwind;
