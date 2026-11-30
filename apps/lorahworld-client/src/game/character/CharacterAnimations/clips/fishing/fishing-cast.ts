"use client";

import type { AnimationClipConfig } from "@/game/character";

// Casting a fishing line, an upper-body clip (the legs keep whatever the
// movement clip has them doing): the rod hand swings up and back over the
// shoulder, the torso turning into the wind-up, then whips forward and
// down, the free arm out for balance, and settles with the rod held out
// over the water. The duration must stay in sync with
// FISHING_CAST_ANIMATION_SECONDS in `game/fishing/fishing-controls.ts`.
const fishingCast: AnimationClipConfig<"fishing_cast"> = {
  id: "fishing_cast",
  label: "Casting a Line",
  duration: 0.6,
  loop: false,
  upperBody: true,
  carriesHeldItem: false,
  keyframes: [
    {
      // The rod held out, ready
      time: 0,
      transforms: {
        torso: { rotation: [0.04, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armRight: { rotation: [-0.6, 0, 0.06] },
        lowerArmRight: { rotation: [-0.6, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
      },
    },
    {
      // Wound up: the rod back over the shoulder, leaning into it
      time: 0.2,
      transforms: {
        torso: { rotation: [-0.06, 0.28, 0] },
        head: { rotation: [-0.06, -0.24, 0] },
        armRight: { rotation: [-2.85, 0, 0.22] },
        lowerArmRight: { rotation: [-1.35, 0, 0] },
        armLeft: { rotation: [-0.55, 0, -0.25] },
        lowerArmLeft: { rotation: [-0.5, 0, 0] },
      },
    },
    {
      // The whip: the arm flung forward and down, the line running out
      time: 0.34,
      transforms: {
        torso: { rotation: [0.14, -0.12, 0] },
        head: { rotation: [0.02, 0.08, 0] },
        armRight: { rotation: [-1.45, 0, 0.08] },
        lowerArmRight: { rotation: [-0.15, 0, 0] },
        armLeft: { rotation: [-0.2, 0, -0.18] },
        lowerArmLeft: { rotation: [-0.35, 0, 0] },
      },
    },
    {
      // Settled, the rod out over the water
      time: 0.6,
      transforms: {
        torso: { rotation: [0.06, 0, 0] },
        head: { rotation: [0.02, 0, 0] },
        armRight: { rotation: [-0.95, 0, 0.06] },
        lowerArmRight: { rotation: [-0.45, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
      },
    },
  ],
};

export default fishingCast;
