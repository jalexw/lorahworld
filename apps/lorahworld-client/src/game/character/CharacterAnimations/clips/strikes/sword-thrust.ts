"use client";

import type { AnimationClipConfig } from "@/game/character";

// Thrust: the sword drawn back to the hip, then a lunge — the right foot
// stepping out, the body dropping into it — driving the point straight
// ahead at chest height, the left arm flung back for balance; held a beat,
// then the swordsman recovers. The whole body (`body`) drops into the
// lunge. Sign conventions match the other clips (character faces +Z).
const swordThrust: AnimationClipConfig<"sword_thrust"> = {
  id: "sword_thrust",
  label: "Sword Thrust",
  duration: 0.5,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Draw back: the point levelled ahead from beside the hip, weight on
      // the back foot
      time: 0,
      transforms: {
        torso: { rotation: [0.05, 0.35, 0] },
        armRight: { rotation: [0.88, 0.07, 0.53] },
        lowerArmRight: { rotation: [-2.07, 0, 0] },
        handRight: { rotation: [1.84, 0.01, 0.07] },
        armLeft: { rotation: [-0.6, 0, 0.3] },
        lowerArmLeft: { rotation: [-0.9, 0, 0] },
        head: { rotation: [0, -0.3, 0] },
        body: { position: [0, -0.04, 0] },
        legLeft: { rotation: [-0.25, 0, 0] },
        lowerLegLeft: { rotation: [0.7, 0, 0] },
        legRight: { rotation: [0.2, 0, 0] },
        lowerLegRight: { rotation: [0.27, 0, 0] },
      },
    },
    {
      // The lunge: the right foot out, the arm driven straight, the point at
      // chest height
      time: 0.15,
      transforms: {
        torso: { rotation: [0.25, -0.2, 0] },
        armRight: { rotation: [-1.47, 0.07, -0.42] },
        lowerArmRight: { rotation: [-0.64, 0, 0] },
        handRight: { rotation: [1.76, -0.36, -1.58] },
        armLeft: { rotation: [0.7, 0, 0.35] },
        lowerArmLeft: { rotation: [-0.4, 0, 0] },
        head: { rotation: [-0.15, 0.2, 0] },
        body: { position: [0, -0.1, 0] },
        legLeft: { rotation: [0.5, 0, 0] },
        lowerLegLeft: { rotation: [0.14, 0, 0] },
        legRight: { rotation: [-0.75, 0, 0] },
        lowerLegRight: { rotation: [1.08, 0, 0] },
      },
    },
    {
      // Held at full stretch a beat
      time: 0.28,
      transforms: {
        torso: { rotation: [0.27, -0.22, 0] },
        armRight: { rotation: [-1.51, 0.2, -0.44] },
        lowerArmRight: { rotation: [-0.49, 0, 0] },
        handRight: { rotation: [1.83, -0.35, -1.37] },
        armLeft: { rotation: [0.75, 0, 0.35] },
        lowerArmLeft: { rotation: [-0.4, 0, 0] },
        head: { rotation: [-0.17, 0.22, 0] },
        body: { position: [0, -0.11, 0] },
        legLeft: { rotation: [0.5, 0, 0] },
        lowerLegLeft: { rotation: [0.2, 0, 0] },
        legRight: { rotation: [-0.75, 0, 0] },
        lowerLegRight: { rotation: [1.17, 0, 0] },
      },
    },
    {
      // Recover into the weapon's carry pose, the feet back together
      time: 0.5,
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
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
  ],
};

export default swordThrust;
