"use client";

import type { AnimationClipConfig } from "@/game/character";

// Reaping Sweep: feet set wide, the torso wound round to the right with
// the axe held low behind, both hands on the haft; then the whole upper
// body unwinds, sweeping the axe flat at waist height round the front to
// the far left, and back. Sign conventions match the other clips
// (character faces +Z; a positive torso rotation.y turns it right).
const axeReapingSweep: AnimationClipConfig<"axe_reaping_sweep"> = {
  id: "axe_reaping_sweep",
  label: "Reaping Sweep",
  duration: 0.65,
  loop: false,
  // The arms swing the weapon themselves: no carry pose on top
  carriesHeldItem: false,
  keyframes: [
    {
      // Wound up: the torso turned right, the axe low and back in the right
      // hand, its bit outward, the left reaching across
      time: 0,
      transforms: {
        torso: { rotation: [0.1, 0.7, 0] },
        armRight: { rotation: [1.17, 0.04, 0.7] },
        lowerArmRight: { rotation: [-2.15, 0, 0] },
        handRight: { rotation: [2.73, 1.35, 2.85] },
        armLeft: { rotation: [-0.9, 0, 0.35] },
        lowerArmLeft: { rotation: [-0.9, 0, 0] },
        head: { rotation: [0, -0.55, 0] },
        body: { position: [0, -0.07, 0] },
        legLeft: { rotation: [-0.15, 0, -0.14] },
        lowerLegLeft: { rotation: [0.82, 0, 0] },
        legRight: { rotation: [-0.05, 0, 0.14] },
        lowerLegRight: { rotation: [0.73, 0, 0] },
      },
    },
    {
      // Coming round: the axe swung out flat at the right side, the bit
      // leading forward
      time: 0.1,
      transforms: {
        torso: { rotation: [0.12, 0.4, 0] },
        armRight: { rotation: [-0.17, 0.04, 0.25] },
        lowerArmRight: { rotation: [-1.7, 0, 0] },
        handRight: { rotation: [1.56, -0.37, -1.85] },
        armLeft: { rotation: [-0.8, 0, 0.3] },
        lowerArmLeft: { rotation: [-0.9, 0, 0] },
        head: { rotation: [0, -0.3, 0] },
        body: { position: [0, -0.08, 0] },
        legLeft: { rotation: [-0.15, 0, -0.14] },
        lowerLegLeft: { rotation: [0.87, 0, 0] },
        legRight: { rotation: [-0.05, 0, 0.14] },
        lowerLegRight: { rotation: [0.78, 0, 0] },
      },
    },
    {
      // The sweep, half way: the left hand on the haft, the axe flat in front
      // at waist height, the bit leading left
      time: 0.2,
      transforms: {
        torso: { rotation: [0.15, 0.12, 0] },
        armRight: { rotation: [-0.63, 0.59, -1.12] },
        lowerArmRight: { rotation: [0, 0, 0] },
        handRight: { rotation: [1.66, -0.25, -0.35] },
        armLeft: { rotation: [-0.76, -0.78, 0.96] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [0, 0, 0] },
        body: { position: [0, -0.09, 0] },
        legLeft: { rotation: [-0.15, 0, -0.14] },
        lowerLegLeft: { rotation: [0.92, 0, 0] },
        legRight: { rotation: [-0.05, 0, 0.14] },
        lowerLegRight: { rotation: [0.83, 0, 0] },
      },
    },
    {
      // Swept round to the far left
      time: 0.32,
      transforms: {
        torso: { rotation: [0.15, -0.7, 0] },
        armRight: { rotation: [-0.95, -0.73, -0.55] },
        lowerArmRight: { rotation: [-1.13, 0, 0] },
        handRight: { rotation: [1.75, -0.29, -1.56] },
        armLeft: { rotation: [-0.66, -0.64, 1.09] },
        lowerArmLeft: { rotation: [0, 0, 0] },
        head: { rotation: [0, 0.5, 0] },
        body: { position: [0, -0.08, 0] },
        legLeft: { rotation: [-0.15, 0, -0.14] },
        lowerLegLeft: { rotation: [0.87, 0, 0] },
        legRight: { rotation: [-0.05, 0, 0.14] },
        lowerLegRight: { rotation: [0.78, 0, 0] },
      },
    },
    {
      // Recover into the weapon's carry pose, the feet drawn in
      time: 0.65,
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

export default axeReapingSweep;
