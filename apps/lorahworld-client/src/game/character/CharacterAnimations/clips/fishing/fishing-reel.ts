"use client";

import type { AnimationClipConfig } from "@/game/character";

// Reeling a line in, an upper-body clip: the rod hand yanks up to set the
// hook and lift the catch out of the water, the free hand winding at the
// reel, then both come back down. The duration must stay in sync with
// FISHING_REEL_ANIMATION_SECONDS in `game/fishing/fishing-controls.ts`.
const fishingReel: AnimationClipConfig<"fishing_reel"> = {
  id: "fishing_reel",
  label: "Reeling In",
  duration: 0.45,
  loop: false,
  upperBody: true,
  carriesHeldItem: false,
  keyframes: [
    {
      // The rod out over the water
      time: 0,
      transforms: {
        torso: { rotation: [0.06, 0, 0] },
        head: { rotation: [0.02, 0, 0] },
        armRight: { rotation: [-0.95, 0, 0.06] },
        lowerArmRight: { rotation: [-0.45, 0, 0] },
        armLeft: { rotation: [-0.6, 0, -0.1] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
      },
    },
    {
      // The yank: the rod hauled up, leaning back, the free hand winding
      time: 0.15,
      transforms: {
        torso: { rotation: [-0.1, 0.05, 0] },
        head: { rotation: [-0.12, 0, 0] },
        armRight: { rotation: [-2.1, 0, 0.12] },
        lowerArmRight: { rotation: [-1.1, 0, 0] },
        armLeft: { rotation: [-0.9, 0, -0.15] },
        lowerArmLeft: { rotation: [-1.5, 0, 0] },
      },
    },
    {
      // Winding on
      time: 0.3,
      transforms: {
        torso: { rotation: [-0.04, 0.02, 0] },
        head: { rotation: [-0.06, 0, 0] },
        armRight: { rotation: [-1.75, 0, 0.1] },
        lowerArmRight: { rotation: [-0.9, 0, 0] },
        armLeft: { rotation: [-0.7, 0, -0.12] },
        lowerArmLeft: { rotation: [-1.1, 0, 0] },
      },
    },
    {
      // Arms lowering; the crossfade carries them home
      time: 0.45,
      transforms: {
        torso: { rotation: [0.03, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armRight: { rotation: [-0.7, 0, 0.05] },
        lowerArmRight: { rotation: [-0.55, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
      },
    },
  ],
};

export default fishingReel;
