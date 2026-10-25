// bird-pose.ts
//
// How one bird (or bat) is posed this frame — where it is, which way it
// heads, how it pitches and banks, where its wings are in their beat and
// whether they are folded — the one shape every bird effect (flocks,
// perched birds, bats) hands the renderer, which turns it into the
// instance matrices of the bird's body and wings (`render/bird-instances.ts`).

import type { BirdKindId } from "./bird-kinds";

export interface IBirdPose {
  x: number;
  y: number;
  z: number;
  /** Its heading: rotation about the vertical, 0 facing +z (`atan2(vx, vz)`). */
  yaw: number;
  /** Nose up (positive) or down, in radians. */
  pitch: number;
  /** Banked about its length, in radians (negative lowers its +x wing, the inside of a turn towards +x). */
  roll: number;
  /** Its wings' angle from level, in radians: positive raised, negative lowered. */
  flap: number;
  /** How far its wings are folded back along its body (perched), in [0, 1]. */
  fold: number;
  /** How much of it shows (shrinking out of sight as it fades), in [0, 1]. */
  scale: number;
}

/** Where the bird effects hand each bird they draw this frame (the pose is reused: copy what you keep). */
export type TBirdPoseSink = (kind: BirdKindId, pose: IBirdPose) => void;

export function createBirdPose(): IBirdPose {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, flap: 0, fold: 0, scale: 1 };
}

/** The pose's heading and pitch from a velocity (pitch limited to `max_pitch`). */
export function aimBirdPose(pose: IBirdPose, vx: number, vy: number, vz: number, max_pitch: number = 0.6): void {
  const ground: number = Math.hypot(vx, vz);
  if (ground > 1e-6) {
    pose.yaw = Math.atan2(vx, vz);
  }
  pose.pitch = Math.max(-max_pitch, Math.min(max_pitch, Math.atan2(vy, Math.max(ground, 1e-6))));
}
