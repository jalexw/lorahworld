// perch-tracker.ts
//
// Keeps the birds down near the camera. Twice a second (or as the camera
// moves on) it rolls the small cells round it (`perch-spawns.ts`) and lands
// a group (`perch-groups.ts`) wherever one is due — unless somebody is
// standing right there. Every frame it scares up any group a player comes
// within a few paces of (further for one running past), sends the groups
// off when the weather turns or their time is up, startles those whose
// block was broken from under them, and hands each bird's pose — coming
// in to land, hopping and pecking, or fleeing — to the sink. Testable with
// injected terrain, blocks and players; allocates only on those events.

import { atmosphereHash01 } from "../../atmosphere/atmosphere-hash";
import type { IBirdConditions } from "../bird-conditions";
import type { IBirdTerrainSamplers } from "../bird-ground";
import { createBirdPose, type TBirdPoseSink } from "../bird-pose";
import { createPerchedStance } from "./perched-stance";
import { perchSpawnsNear, isPerchOut } from "./perch-spawns";
import {
  createPerchGroup,
  groupFlights,
  isPerchBlock,
  type IPerchGroup,
  type TBlockTypeAt,
} from "./perch-groups";
import { drawPerchGroup, PERCH_VIEW_DISTANCE, type IPerchPoseScratch } from "./perch-poses";
import { TAKE_OFF_SECONDS } from "./take-off-flight";

export { PERCH_VIEW_DISTANCE };

/** The most groups down at once (the nearest). */
export const MAX_PERCH_GROUPS = 8 as const satisfies number;
export const PERCH_REFRESH_SECONDS = 0.5 as const satisfies number;
export const PERCH_REFRESH_DISTANCE = 4 as const satisfies number;
/** How close a walking player comes before the birds fly up, and a running one. */
export const SCARE_RADIUS = 6 as const satisfies number;
export const SPRINT_SCARE_RADIUS = 10 as const satisfies number;

export interface IBirdScarer {
  x: number;
  y: number;
  z: number;
  sprinting: boolean;
}

export interface IPerchTrackerInput {
  readonly world_seed: number;
  readonly now_s: number;
  readonly camera_x: number;
  readonly camera_z: number;
  readonly conditions: IBirdConditions;
  readonly samplers: IBirdTerrainSamplers;
  readonly blockAt: TBlockTypeAt;
  /** Whether the loaded blocks changed since the last update (a perch may be gone). */
  readonly blocks_changed: boolean;
  readonly scarers: readonly IBirdScarer[];
}

export interface IPerchTracker {
  update(input: IPerchTrackerInput, sink: TBirdPoseSink): void;
  /** How many groups are down (or taking off) now. */
  readonly size: number;
  reset(): void;
}

/** The scarer close enough to startle a group, if any. */
export function findScarer(group: IPerchGroup, scarers: readonly IBirdScarer[]): IBirdScarer | null {
  const x: number = group.perch_top?.x ?? group.spawn.anchor_x;
  const z: number = group.perch_top?.z ?? group.spawn.anchor_z;
  for (const scarer of scarers) {
    const reach: number = (scarer.sprinting ? SPRINT_SCARE_RADIUS : SCARE_RADIUS) + group.hop_radius;
    const level: boolean = !group.perch_top || Math.abs(scarer.y - group.perch_top.y) < reach;
    if (level && Math.hypot(scarer.x - x, scarer.z - z) < reach) {
      return scarer;
    }
  }
  return null;
}

function takeOff(group: IPerchGroup, at: number, dir_x: number, dir_z: number, samplers: IBirdTerrainSamplers): void {
  const length: number = Math.hypot(dir_x, dir_z) || 1;
  group.take_off = { at, flights: groupFlights(group, at, dir_x / length, dir_z / length, samplers) };
}

function leaveOnItsOwn(group: IPerchGroup, at: number, samplers: IBirdTerrainSamplers): void {
  const angle: number = atmosphereHash01(group.spawn.seed, 0, 12) * Math.PI * 2;
  takeOff(group, at, Math.cos(angle), Math.sin(angle), samplers);
}

function isPerchStanding(group: IPerchGroup, blockAt: TBlockTypeAt): boolean {
  const top = group.perch_top;
  if (!top) {
    return true;
  }
  const block = blockAt(Math.floor(top.x), top.y - 1, Math.floor(top.z));
  return block !== undefined && isPerchBlock(block) && blockAt(Math.floor(top.x), top.y, Math.floor(top.z)) === undefined;
}

export function createPerchTracker(): IPerchTracker {
  const groups = new Map<string, IPerchGroup>();
  const barren = new Set<string>();
  /** Groups that have taken off, gone for the rest of their slot (key → the slot's end). */
  const gone = new Map<string, number>();
  let refreshed_at = -Infinity;
  let refreshed_x = 0;
  let refreshed_z = 0;
  const scratch: IPerchPoseScratch = {
    pose: createBirdPose(),
    stance: createPerchedStance(),
    foot: { x: 0, y: 0, z: 0 },
  };

  /** Drop a group that is over (its flight done) or out of range; true if it was dropped. */
  const dropIfDone = (key: string, group: IPerchGroup, now_s: number, camera_x: number, camera_z: number): boolean => {
    const { spawn } = group;
    const d: number = Math.hypot(spawn.anchor_x - camera_x, spawn.anchor_z - camera_z);
    if (now_s < spawn.end_s + TAKE_OFF_SECONDS && now_s >= spawn.start_s && d <= PERCH_VIEW_DISTANCE + 12) {
      return false;
    }
    if (group.take_off) {
      gone.set(key, spawn.end_s);
    }
    groups.delete(key);
    return true;
  };

  const refresh = (input: IPerchTrackerInput): void => {
    const { now_s, camera_x, camera_z, conditions } = input;
    refreshed_at = now_s;
    refreshed_x = camera_x;
    refreshed_z = camera_z;
    for (const [key, end_s] of gone) {
      if (end_s <= now_s) {
        gone.delete(key);
      }
    }
    for (const [key, group] of groups) {
      dropIfDone(key, group, now_s, camera_x, camera_z);
    }
    if (conditions.cavern || conditions.day <= 0) {
      return;
    }
    const spawns = perchSpawnsNear(input.world_seed, camera_x, camera_z, PERCH_VIEW_DISTANCE + 4, now_s)
      .filter(
        (spawn) =>
          !groups.has(spawn.key) &&
          !gone.has(spawn.key) &&
          !barren.has(spawn.key) &&
          isPerchOut(spawn, conditions.day),
      )
      .sort((a, b) => Math.hypot(a.anchor_x - camera_x, a.anchor_z - camera_z) - Math.hypot(b.anchor_x - camera_x, b.anchor_z - camera_z));
    for (const spawn of spawns) {
      if (groups.size >= MAX_PERCH_GROUPS) {
        break;
      }
      const group = createPerchGroup(spawn, input.samplers, input.blockAt);
      if (group === null) {
        barren.add(spawn.key);
      } else if (group !== undefined) {
        // Birds don't come down at somebody's feet
        if (findScarer(group, input.scarers)) {
          group.take_off = { at: -Infinity, flights: [] };
        }
        groups.set(spawn.key, group);
      }
    }
    if (barren.size > 1024) {
      barren.clear();
    }
  };

  return {
    get size() {
      return groups.size;
    },
    update(input, sink) {
      const { now_s, camera_x, camera_z, conditions, samplers } = input;
      if (
        now_s - refreshed_at >= PERCH_REFRESH_SECONDS ||
        now_s < refreshed_at ||
        Math.hypot(camera_x - refreshed_x, camera_z - refreshed_z) >= PERCH_REFRESH_DISTANCE
      ) {
        refresh(input);
      }
      for (const [key, group] of groups) {
        if (dropIfDone(key, group, now_s, camera_x, camera_z)) {
          continue;
        }
        const { spawn } = group;
        const d: number = Math.hypot(spawn.anchor_x - camera_x, spawn.anchor_z - camera_z);
        if (!group.take_off) {
          const scarer = findScarer(group, input.scarers);
          if (now_s >= spawn.end_s || conditions.day <= 0 || conditions.cavern) {
            leaveOnItsOwn(group, Math.min(now_s, spawn.end_s), samplers);
          } else if (scarer) {
            takeOff(group, now_s, spawn.anchor_x - scarer.x, spawn.anchor_z - scarer.z, samplers);
          } else if (input.blocks_changed && !isPerchStanding(group, input.blockAt)) {
            leaveOnItsOwn(group, now_s, samplers);
          }
        }
        drawPerchGroup(group, now_s, d, samplers, scratch, sink);
      }
    },
    reset() {
      groups.clear();
      barren.clear();
      gone.clear();
      refreshed_at = -Infinity;
    },
  };
}
