"use client";

import type { AnimationClipConfig } from "@/game/character";
import {
  getBentLegAnkleRise,
  PlayerModelShape,
  type IPlayerModelShape,
} from "@lorahworld/common/player";

// Crouch walk: the held squat of `crouching` with a slow, short-strided
// waddle on top. Sign conventions match the other clips (the character faces
// +Z); see `crouching` for how the hips are dropped and why the legs carry
// their own position tracks.
//
// Every pose keeps both legs folded by the same total amount — the thigh and
// shin angles are chosen so 0.3*(cos thigh + cos shin) stays at ~0.376 on
// the classic rig — so one hip height (HIP_DROP) keeps both feet on the
// ground through the whole cycle instead of the character bobbing up and
// down out of the crouch. The feet counter-rotate against the shin so the
// planted foot stays flat and the trailing one rolls onto its toe. The
// drop is derived from the planted leg's bend on the rig the clip is built
// for (a factory of the rig's shape, like `crouching`).
const PLANTED_THIGH_ROTATION = -1.25;
const PLANTED_KNEE_BEND = 1.6;

/** The stride is slower than the standing walk's 0.7s cycle. */
const CYCLE_SECONDS = 0.9;

/**
 * The ground speed this short waddle is drawn for (world units per
 * second); a crouching player creeps a little faster, so it plays
 * quickened (see `locomotion-playback.ts`).
 */
const CROUCH_WALK_GROUND_SPEED = 1.3;

export function createCrouchWalkingClip(
  shape: IPlayerModelShape,
): AnimationClipConfig<"crouch_walking"> {
  const HIP_DROP: number = -getBentLegAnkleRise(
    shape,
    PLANTED_THIGH_ROTATION,
    PLANTED_KNEE_BEND,
  );
  return {
  id: "crouch_walking",
  label: "Crouch Walking",
  duration: CYCLE_SECONDS,
  loop: true,
  groundSpeed: CROUCH_WALK_GROUND_SPEED,
  keyframes: [
    {
      // Left foot plants in front, right leg trails behind on its toe
      time: 0,
      transforms: {
        torso: { position: [0, HIP_DROP, 0], rotation: [0.34, -0.05, 0] },
        head: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [-0.15, 0, 0.08] },
        armRight: { rotation: [-0.75, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.5, 0, 0] },
        lowerArmRight: { rotation: [-0.7, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [-1.25, 0, -0.06] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [-0.55, 0, 0.06] },
        lowerLegLeft: { rotation: [1.6, 0, 0] },
        lowerLegRight: { rotation: [1.71, 0, 0] },
        footLeft: { rotation: [-0.3, 0, 0] },
        footRight: { rotation: [-0.85, 0, 0] },
      },
    },
    {
      // Passing: weight over the left leg, right knee swings through
      time: 0.225,
      transforms: {
        torso: { position: [0, HIP_DROP + 0.014, 0], rotation: [0.34, 0, 0] },
        head: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [-0.45, 0, 0.08] },
        armRight: { rotation: [-0.45, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        lowerArmRight: { rotation: [-0.6, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [-0.85, 0, -0.06] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [-1.1, 0, 0.06] },
        lowerLegLeft: { rotation: [1.78, 0, 0] },
        lowerLegRight: { rotation: [1.74, 0, 0] },
        footLeft: { rotation: [-0.7, 0, 0] },
        footRight: { rotation: [-0.5, 0, 0] },
      },
    },
    {
      // Right foot plants in front, left leg trails behind on its toe
      time: 0.45,
      transforms: {
        torso: { position: [0, HIP_DROP, 0], rotation: [0.34, 0.05, 0] },
        head: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [-0.75, 0, 0.08] },
        armRight: { rotation: [-0.15, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.7, 0, 0] },
        lowerArmRight: { rotation: [-0.5, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [-0.55, 0, -0.06] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [-1.25, 0, 0.06] },
        lowerLegLeft: { rotation: [1.71, 0, 0] },
        lowerLegRight: { rotation: [1.6, 0, 0] },
        footLeft: { rotation: [-0.85, 0, 0] },
        footRight: { rotation: [-0.3, 0, 0] },
      },
    },
    {
      // Passing: weight over the right leg, left knee swings through
      time: 0.675,
      transforms: {
        torso: { position: [0, HIP_DROP + 0.014, 0], rotation: [0.34, 0, 0] },
        head: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [-0.45, 0, 0.08] },
        armRight: { rotation: [-0.45, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        lowerArmRight: { rotation: [-0.6, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [-1.1, 0, -0.06] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [-0.85, 0, 0.06] },
        lowerLegLeft: { rotation: [1.74, 0, 0] },
        lowerLegRight: { rotation: [1.78, 0, 0] },
        footLeft: { rotation: [-0.5, 0, 0] },
        footRight: { rotation: [-0.7, 0, 0] },
      },
    },
    {
      // Wrap back to the starting pose for a seamless loop
      time: CYCLE_SECONDS,
      transforms: {
        torso: { position: [0, HIP_DROP, 0], rotation: [0.34, -0.05, 0] },
        head: { rotation: [-0.3, 0, 0] },
        armLeft: { rotation: [-0.15, 0, 0.08] },
        armRight: { rotation: [-0.75, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.5, 0, 0] },
        lowerArmRight: { rotation: [-0.7, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [-1.25, 0, -0.06] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [-0.55, 0, 0.06] },
        lowerLegLeft: { rotation: [1.6, 0, 0] },
        lowerLegRight: { rotation: [1.71, 0, 0] },
        footLeft: { rotation: [-0.3, 0, 0] },
        footRight: { rotation: [-0.85, 0, 0] },
      },
    },
  ],
  };
}

/** The clip for the classic rig (tests and tools). */
const crouchWalking: AnimationClipConfig<"crouch_walking"> =
  createCrouchWalkingClip(new PlayerModelShape());

export default crouchWalking;
