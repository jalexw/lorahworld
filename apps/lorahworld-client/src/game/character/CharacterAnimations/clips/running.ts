"use client";

import type { AnimationClipConfig } from "@/game/character";
import { WALK_SPEED } from "@lorahworld/common/physics";

// Sign conventions match the walking clip (the character faces +Z in model
// space):
// - legs/arms pivot at hip/shoulder: negative rotation.x swings forward
// - lower legs pivot at the knee: positive rotation.x bends the knee back
// - lower arms pivot at the elbow: negative rotation.x bends the elbow forward
// - torso: positive rotation.x leans forward; rotation.y counter-twists the
//   shoulders against the hips
//
// Against the walk this cycle is faster, swings the limbs much further, keeps
// the elbows bent near a right angle, and leans the torso into the stride. It
// also has a real flight phase: at mid-stride the torso *and* both legs lift
// together (the legs are siblings of the torso in the rig, so they need their
// own position tracks to rise with it) and settle back down on foot strike.
//
// This is the jog a player moves at normally (without sprinting), so it is
// drawn for WALK_SPEED; sprinting has its own, harder-driven clip.
const running: AnimationClipConfig<"running"> = {
  id: "running",
  label: "Running",
  duration: 0.5,
  loop: true,
  groundSpeed: WALK_SPEED,
  keyframes: [
    {
      // Left foot strikes in front and absorbs; right leg trails behind
      time: 0,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [-0.7, 0, 0] },
        lowerLegLeft: { rotation: [0.45, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0.6, 0, 0] },
        lowerLegRight: { rotation: [1.0, 0, 0] },
        armLeft: { rotation: [0.75, 0, 0.1] },
        lowerArmLeft: { rotation: [-1.15, 0, 0] },
        armRight: { rotation: [-0.8, 0, -0.1] },
        lowerArmRight: { rotation: [-1.45, 0, 0] },
        torso: { position: [0, -0.03, 0], rotation: [0.22, -0.1, 0] },
        head: { rotation: [-0.14, 0, 0] },
      },
    },
    {
      // Flight: right knee drives up and forward, left heel kicks up behind
      time: 0.125,
      transforms: {
        legLeft: { position: [0, 0.1, 0], rotation: [0.7, 0, 0] },
        lowerLegLeft: { rotation: [1.35, 0, 0] },
        legRight: { position: [0, 0.1, 0], rotation: [-1.0, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] },
        armLeft: { rotation: [0, 0, 0.1] },
        lowerArmLeft: { rotation: [-1.5, 0, 0] },
        armRight: { rotation: [0, 0, -0.1] },
        lowerArmRight: { rotation: [-1.5, 0, 0] },
        torso: { position: [0, 0.1, 0], rotation: [0.2, 0, 0] },
        head: { rotation: [-0.12, 0, 0] },
      },
    },
    {
      // Right foot strikes in front and absorbs; left leg trails behind
      time: 0.25,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [0.6, 0, 0] },
        lowerLegLeft: { rotation: [1.0, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [-0.7, 0, 0] },
        lowerLegRight: { rotation: [0.45, 0, 0] },
        armLeft: { rotation: [-0.8, 0, 0.1] },
        lowerArmLeft: { rotation: [-1.45, 0, 0] },
        armRight: { rotation: [0.75, 0, -0.1] },
        lowerArmRight: { rotation: [-1.15, 0, 0] },
        torso: { position: [0, -0.03, 0], rotation: [0.22, 0.1, 0] },
        head: { rotation: [-0.14, 0, 0] },
      },
    },
    {
      // Flight: left knee drives up and forward, right heel kicks up behind
      time: 0.375,
      transforms: {
        legLeft: { position: [0, 0.1, 0], rotation: [-1.0, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        legRight: { position: [0, 0.1, 0], rotation: [0.7, 0, 0] },
        lowerLegRight: { rotation: [1.35, 0, 0] },
        armLeft: { rotation: [0, 0, 0.1] },
        lowerArmLeft: { rotation: [-1.5, 0, 0] },
        armRight: { rotation: [0, 0, -0.1] },
        lowerArmRight: { rotation: [-1.5, 0, 0] },
        torso: { position: [0, 0.1, 0], rotation: [0.2, 0, 0] },
        head: { rotation: [-0.12, 0, 0] },
      },
    },
    {
      // Wrap back to the starting pose for a seamless loop
      time: 0.5,
      transforms: {
        legLeft: { position: [0, 0, 0], rotation: [-0.7, 0, 0] },
        lowerLegLeft: { rotation: [0.45, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0.6, 0, 0] },
        lowerLegRight: { rotation: [1.0, 0, 0] },
        armLeft: { rotation: [0.75, 0, 0.1] },
        lowerArmLeft: { rotation: [-1.15, 0, 0] },
        armRight: { rotation: [-0.8, 0, -0.1] },
        lowerArmRight: { rotation: [-1.45, 0, 0] },
        torso: { position: [0, -0.03, 0], rotation: [0.22, -0.1, 0] },
        head: { rotation: [-0.14, 0, 0] },
      },
    },
  ],
};

export default running;
