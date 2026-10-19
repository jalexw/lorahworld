"use client";

import type { AnimationClipConfig } from "@/game/character";

// The sword's own strike: a quick cut from high beside the right shoulder
// down and across to the low left, the torso uncoiling into it. From the
// waist up, so the legs keep moving under a slash. The wrist (handRight)
// turns the blade along the cut. Sign conventions match the other clips
// (character faces +Z; negative arm rotation.x swings forward).
const swordSlash: AnimationClipConfig<"sword_slash"> = {
  id: "sword_slash",
  label: "Sword Slash",
  duration: 0.4,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  // Struck from the waist up, so the legs keep walking or running under it
  upperBody: true,
  keyframes: [
    {
      // Wind-up: the blade raised out beside the head, pointing back over the
      // shoulder, the torso coiled
      time: 0,
      transforms: {
        torso: { rotation: [0.02, 0.4, 0] },
        armRight: { rotation: [-1.28, 0.01, 0.91] },
        lowerArmRight: { rotation: [-1.37, 0, 0] },
        handRight: { rotation: [1.12, 0.3, -1.64] },
        armLeft: { rotation: [-0.45, 0, 0.15] },
        lowerArmLeft: { rotation: [-0.7, 0, 0] },
        head: { rotation: [0, -0.3, 0] },
      },
    },
    {
      // The cut: the blade sweeps across in front, the torso uncoiling
      time: 0.13,
      transforms: {
        torso: { rotation: [0.12, -0.2, 0] },
        armRight: { rotation: [-1.13, -0.65, -0.15] },
        lowerArmRight: { rotation: [-1.46, 0, 0] },
        handRight: { rotation: [-2.94, -0.12, -0.08] },
        armLeft: { rotation: [0.3, 0, 0.12] },
        lowerArmLeft: { rotation: [-0.4, 0, 0] },
        head: { rotation: [0, 0.15, 0] },
      },
    },
    {
      // Follow-through: the blade carries on down to the low left
      time: 0.22,
      transforms: {
        torso: { rotation: [0.14, -0.38, 0] },
        armRight: { rotation: [-1.14, -0.39, -0.84] },
        lowerArmRight: { rotation: [-0.44, 0, 0] },
        handRight: { rotation: [1.45, -0.13, -2.36] },
        armLeft: { rotation: [0.35, 0, 0.12] },
        lowerArmLeft: { rotation: [-0.35, 0, 0] },
        head: { rotation: [0, 0.25, 0] },
      },
    },
    {
      // Recover into the weapon's carry pose, so the carry eases back in
      // without a jolt
      time: 0.4,
      transforms: {
        torso: { rotation: [0.02, 0, 0] },
        armRight: { rotation: [-0.5, 0, 0] },
        lowerArmRight: { rotation: [-1, 0, 0] },
        handRight: { rotation: [1.5, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        head: { rotation: [0, 0, 0] },
      },
    },
  ],
};

export default swordSlash;
