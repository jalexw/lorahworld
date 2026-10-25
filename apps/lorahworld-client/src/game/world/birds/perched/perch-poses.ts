// perch-poses.ts
//
// Draws one group of birds that came down: fleeing (once it has taken off),
// coming in to land, or standing about — hopping, pecking and turning, its
// wings folded but for a flick on each hop, a gull bobbing on the water —
// each bird's pose handed to the sink, the whole group fading at the edge
// of view. Pure; allocates nothing (the scratch is the caller's).

import { smoothstep } from "../bird-math";
import type { IBirdPose, TBirdPoseSink } from "../bird-pose";
import type { IBirdTerrainSamplers } from "../bird-ground";
import type { IPerchedStance } from "./perched-stance";
import { perchedFooting, type IPerchGroup } from "./perch-groups";
import { LANDING_SECONDS, landingPose, takeOffPose } from "./take-off-flight";

/** Perched birds show within this of the camera (fading over the last few units). */
export const PERCH_VIEW_DISTANCE = 32 as const satisfies number;
const PERCH_FADE_DISTANCE = 6;

export interface IPerchPoseScratch {
  readonly pose: IBirdPose;
  readonly stance: IPerchedStance;
  readonly foot: { x: number; y: number; z: number };
}

/** Hand every bird of a group the camera is `distance` away from to the sink. */
export function drawPerchGroup(
  group: IPerchGroup,
  now_s: number,
  distance: number,
  samplers: IBirdTerrainSamplers,
  scratch: IPerchPoseScratch,
  sink: TBirdPoseSink,
): void {
  const { spawn, kind, take_off } = group;
  const { pose, stance, foot } = scratch;
  if (take_off) {
    for (const flight of take_off.flights) {
      if (takeOffPose(flight, kind, now_s - take_off.at, pose)) {
        sink(kind.id, pose);
      }
    }
    return;
  }
  const fade: number = 1 - smoothstep(PERCH_VIEW_DISTANCE - PERCH_FADE_DISTANCE, PERCH_VIEW_DISTANCE, distance);
  if (fade <= 0) {
    return;
  }
  if (now_s < spawn.start_s + LANDING_SECONDS) {
    for (const flight of group.landings) {
      if (landingPose(flight, kind, now_s - spawn.start_s, pose)) {
        pose.scale *= fade;
        sink(kind.id, pose);
      }
    }
    return;
  }
  for (let bird = 0; bird < spawn.count; bird++) {
    if (!perchedFooting(group, bird, now_s, samplers, foot, stance)) {
      continue;
    }
    pose.x = foot.x;
    pose.y = foot.y + (group.on_water ? 0.04 * Math.sin(now_s * 2.1 + bird * 1.7) : 0);
    pose.z = foot.z;
    pose.yaw = stance.yaw;
    pose.pitch = stance.pitch;
    pose.roll = 0;
    pose.flap = 0.35 * stance.wing;
    pose.fold = 1 - 0.75 * stance.wing;
    pose.scale = fade;
    sink(kind.id, pose);
  }
}
