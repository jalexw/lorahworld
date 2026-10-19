"use client";

import type { AnimationClipConfig } from "@/game/character";

// The battleaxe's own strike: the axe hauled up beside the head, the bit
// behind, then brought down and across in a heavy diagonal chop — the left
// hand closing on the haft above the right — and carried through to the
// low left. Slower and heavier than the sword's slash. From the waist up,
// so the legs keep moving under it. Sign conventions match the other clips
// (character faces +Z).
const axeCleave: AnimationClipConfig<"axe_cleave"> = {
  id: "axe_cleave",
  label: "Axe Cleave",
  duration: 0.55,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  // Struck from the waist up, so the legs keep walking or running under it
  upperBody: true,
  keyframes: [
    {
      // Wind-up: the haft raised beside the head, the bit up behind the
      // shoulder
      time: 0,
      transforms: {
        torso: { rotation: [-0.05, 0.45, 0] },
        armRight: { rotation: [-1.1, -0.12, 0.92] },
        lowerArmRight: { rotation: [-1.31, 0, 0] },
        handRight: { rotation: [1.24, 0.47, -1.52] },
        armLeft: { rotation: [-0.9, 0, -0.2] },
        lowerArmLeft: { rotation: [-1.1, 0, 0] },
        head: { rotation: [0, -0.35, 0] },
      },
    },
    {
      // Hauled to the top of the swing
      time: 0.12,
      transforms: {
        torso: { rotation: [-0.08, 0.5, 0] },
        armRight: { rotation: [-1.18, -0.25, 0.93] },
        lowerArmRight: { rotation: [-1.15, 0, 0] },
        handRight: { rotation: [1.23, 0.54, -1.6] },
        armLeft: { rotation: [-1, 0, -0.25] },
        lowerArmLeft: { rotation: [-1.15, 0, 0] },
        head: { rotation: [0, -0.38, 0] },
      },
    },
    {
      // The chop: both hands on the haft, the bit biting down and across in
      // front
      time: 0.24,
      transforms: {
        torso: { rotation: [0.25, -0.25, 0] },
        armRight: { rotation: [-0.91, -0.57, -0.69] },
        lowerArmRight: { rotation: [-1.36, 0, 0] },
        handRight: { rotation: [2.94, 0.15, -0.76] },
        armLeft: { rotation: [-0.69, -0.61, 1.14] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [-0.1, 0.2, 0] },
      },
    },
    {
      // Follow-through: the weight of the head carries it on to the low left
      time: 0.34,
      transforms: {
        torso: { rotation: [0.3, -0.42, 0] },
        armRight: { rotation: [-0.84, -0.81, -0.69] },
        lowerArmRight: { rotation: [-1.03, 0, 0] },
        handRight: { rotation: [2.66, -0.01, -1.12] },
        armLeft: { rotation: [-0.6, -0.41, 0.91] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [-0.12, 0.3, 0] },
      },
    },
    {
      // Recover into the weapon's carry pose, so the carry eases back in
      // without a jolt
      time: 0.55,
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

export default axeCleave;
