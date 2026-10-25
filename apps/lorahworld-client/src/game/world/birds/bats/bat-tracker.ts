// bat-tracker.ts
//
// Keeps the bats round the camera: over the land from dusk through the
// night (thinned by the weather), and underground always. Twice a second
// (or as the camera moves on) it rolls the cells round the camera
// (`bat-spawns.ts`) and keeps the nearest colonies that are out; every
// frame it fades each colony in or out (coming, going, at the edge of
// view) and hands each bat's pose (`bat-flight.ts`) to the sink. Testable
// with injected terrain; allocates only when it re-rolls.

import type { IBirdConditions } from "../bird-conditions";
import { birdFloorAt, birdGroundAt, type IBirdTerrainSamplers } from "../bird-ground";
import { approach, smoothstep } from "../bird-math";
import { aimBirdPose, createBirdPose, type TBirdPoseSink } from "../bird-pose";
import { listBirdKindDefinitions, pickBirdKind, type IBirdKindDefinition } from "../bird-kinds";
import { batOffset, createBatOffset } from "./bat-flight";
import {
  CAVERN_BAT_GRID,
  OVERWORLD_BAT_GRID,
  batColoniesNear,
  batColonyRamp,
  isBatColonyOut,
  type IBatColonySpawn,
  type IBatGrid,
} from "./bat-spawns";

/** The most colonies about at once (the nearest). */
export const MAX_BAT_COLONIES = 8 as const satisfies number;
const BAT_REFRESH_SECONDS = 0.5;
const BAT_REFRESH_DISTANCE = 8;
const BAT_PRESENCE_SECONDS = 1.5;

/** The kind that haunts caves and dungeons, whatever their floor. */
const CAVE_KIND: IBirdKindDefinition | undefined = listBirdKindDefinitions().find((kind) => kind.activity === "night");

export interface IBatTrackerInput {
  readonly world_seed: number;
  readonly now_s: number;
  readonly dt: number;
  readonly camera_x: number;
  readonly camera_z: number;
  readonly conditions: IBirdConditions;
  readonly samplers: IBirdTerrainSamplers;
}

interface IBatColony {
  readonly spawn: IBatColonySpawn;
  readonly grid: IBatGrid;
  readonly kind: IBirdKindDefinition;
  readonly floor: number;
  presence: number;
}

export interface IBatTracker {
  update(input: IBatTrackerInput, sink: TBirdPoseSink): void;
  readonly size: number;
  reset(): void;
}

export function createBatTracker(): IBatTracker {
  const colonies = new Map<string, IBatColony>();
  const wanted = new Set<string>();
  const barren = new Set<string>();
  let refreshed_at = -Infinity;
  let refreshed_x = 0;
  let refreshed_z = 0;
  const pose = createBirdPose();
  const offset = createBatOffset();

  const refresh = (input: IBatTrackerInput): void => {
    const { now_s, camera_x, camera_z, conditions, samplers } = input;
    refreshed_at = now_s;
    refreshed_x = camera_x;
    refreshed_z = camera_z;
    wanted.clear();
    const grid: IBatGrid = conditions.cavern ? CAVERN_BAT_GRID : OVERWORLD_BAT_GRID;
    if (conditions.night <= 0) {
      return;
    }
    const spawns = batColoniesNear(grid, input.world_seed, camera_x, camera_z, now_s)
      .filter((spawn) => !barren.has(spawn.key) && isBatColonyOut(grid, spawn, conditions.night))
      .sort((a, b) => Math.hypot(a.anchor_x - camera_x, a.anchor_z - camera_z) - Math.hypot(b.anchor_x - camera_x, b.anchor_z - camera_z))
      .slice(0, MAX_BAT_COLONIES);
    for (const spawn of spawns) {
      if (colonies.has(spawn.key)) {
        wanted.add(spawn.key);
        continue;
      }
      const ground = birdGroundAt(samplers, spawn.anchor_x, spawn.anchor_z);
      const floor = birdFloorAt(samplers, spawn.anchor_x, spawn.anchor_z);
      if (ground === null || floor === null) {
        continue; // not loaded yet
      }
      const kind = conditions.cavern
        ? CAVE_KIND
        : pickBirdKind(ground, spawn.kind_roll, { activity: "night", near_water: true });
      if (!kind) {
        barren.add(spawn.key);
        continue;
      }
      colonies.set(spawn.key, { spawn, grid, kind, floor, presence: 0 });
      wanted.add(spawn.key);
    }
    if (barren.size > 512) {
      barren.clear();
    }
  };

  return {
    get size() {
      return colonies.size;
    },
    update(input, sink) {
      const { now_s, camera_x, camera_z, conditions } = input;
      if (
        now_s - refreshed_at >= BAT_REFRESH_SECONDS ||
        now_s < refreshed_at ||
        Math.hypot(camera_x - refreshed_x, camera_z - refreshed_z) >= BAT_REFRESH_DISTANCE
      ) {
        refresh(input);
      }
      for (const [key, colony] of colonies) {
        const { spawn, grid, kind } = colony;
        const out: boolean = wanted.has(key) && isBatColonyOut(grid, spawn, conditions.night);
        const d: number = Math.hypot(spawn.anchor_x - camera_x, spawn.anchor_z - camera_z);
        const edge: number = 1 - smoothstep(grid.distance * 0.75, grid.distance, d);
        const target: number = out ? Math.min(batColonyRamp(spawn, now_s), edge) : 0;
        colony.presence = approach(colony.presence, target, input.dt / BAT_PRESENCE_SECONDS);
        if (colony.presence <= 0) {
          if (!out || now_s >= spawn.end_s) {
            colonies.delete(key);
          }
          continue;
        }
        const { flap_amplitude, flap_hz } = kind.flight;
        for (let bat = 0; bat < spawn.count; bat++) {
          batOffset(spawn.seed, bat, now_s, spawn.radius, offset);
          pose.x = spawn.anchor_x + offset.dx;
          pose.y = colony.floor + spawn.height + offset.dy;
          pose.z = spawn.anchor_z + offset.dz;
          aimBirdPose(pose, offset.vx, offset.vy, offset.vz, 0.7);
          pose.roll = 0.3 * Math.sin(now_s * 4.3 + bat * 2.1);
          pose.flap = flap_amplitude * Math.sin(Math.PI * 2 * flap_hz * now_s + bat * 1.9);
          pose.fold = 0;
          pose.scale = colony.presence;
          sink(kind.id, pose);
        }
      }
    },
    reset() {
      colonies.clear();
      wanted.clear();
      barren.clear();
      refreshed_at = -Infinity;
    },
  };
}
