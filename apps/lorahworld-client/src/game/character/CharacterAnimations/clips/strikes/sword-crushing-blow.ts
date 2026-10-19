"use client";

import type { AnimationClipConfig } from "@/game/character";

// Crushing Blow: the sword raised high beside the head, the swordsman
// leaning back into it, then brought down hard in front — the left hand
// closing on the hilt below the right, the body folding and the knees
// bending into a two-handed chop — held as it lands, then recovered. Sign
// conventions match the other clips (character faces +Z).
const swordCrushingBlow: AnimationClipConfig<"sword_crushing_blow"> = {
  id: "sword_crushing_blow",
  label: "Crushing Blow",
  duration: 0.7,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Raise: the blade lifted beside the head, pointing up and back, the
      // left hand coming up across the chest
      time: 0,
      transforms: {
        torso: { rotation: [-0.12, 0.3, 0] },
        armRight: { rotation: [-1.09, -0.18, 1.07] },
        lowerArmRight: { rotation: [-1.26, 0, 0] },
        handRight: { rotation: [1.18, 0.23, -1.63] },
        armLeft: { rotation: [-1.1, 0, -0.35] },
        lowerArmLeft: { rotation: [-1.2, 0, 0] },
        head: { rotation: [0.05, -0.25, 0] },
        body: { position: [0, 0.02, 0] },
        legLeft: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
    {
      // The top of the raise, leaning back
      time: 0.2,
      transforms: {
        torso: { rotation: [-0.18, 0.35, 0] },
        armRight: { rotation: [-1.14, -0.36, 1.06] },
        lowerArmRight: { rotation: [-1.05, 0, 0] },
        handRight: { rotation: [1.11, 0.32, -1.69] },
        armLeft: { rotation: [-1.2, 0, -0.4] },
        lowerArmLeft: { rotation: [-1.25, 0, 0] },
        head: { rotation: [0.08, -0.3, 0] },
        body: { position: [0, 0.03, 0] },
        legLeft: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] },
      },
    },
    {
      // The blow: both hands on the hilt in front, the blade chopping down
      // ahead, the body folding over it
      time: 0.32,
      transforms: {
        torso: { rotation: [0.4, 0, 0] },
        armRight: { rotation: [-0.86, -0.59, -0.71] },
        lowerArmRight: { rotation: [-1.4, 0, 0] },
        handRight: { rotation: [1.25, 0.29, -2.21] },
        armLeft: { rotation: [-1.46, 0.71, 1.25] },
        lowerArmLeft: { rotation: [-1.05, 0, 0] },
        head: { rotation: [-0.3, 0, 0] },
        body: { position: [0, -0.12, 0] },
        legLeft: { rotation: [-0.55, 0, 0] },
        lowerLegLeft: { rotation: [1.26, 0, 0] },
        legRight: { rotation: [0.25, 0, 0] },
        lowerLegRight: { rotation: [0.62, 0, 0] },
      },
    },
    {
      // Held where it landed
      time: 0.46,
      transforms: {
        torso: { rotation: [0.44, 0, 0] },
        armRight: { rotation: [-0.8, -0.63, -0.69] },
        lowerArmRight: { rotation: [-1.41, 0, 0] },
        handRight: { rotation: [1.26, 0.27, -2.17] },
        armLeft: { rotation: [-1.44, 0.75, 1.27] },
        lowerArmLeft: { rotation: [-1.05, 0, 0] },
        head: { rotation: [-0.32, 0, 0] },
        body: { position: [0, -0.13, 0] },
        legLeft: { rotation: [-0.55, 0, 0] },
        lowerLegLeft: { rotation: [1.31, 0, 0] },
        legRight: { rotation: [0.25, 0, 0] },
        lowerLegRight: { rotation: [0.66, 0, 0] },
      },
    },
    {
      // Recover into the weapon's carry pose, standing
      time: 0.7,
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

export default swordCrushingBlow;
