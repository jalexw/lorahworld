// flock-tracker.ts
//
// Keeps the flocks round the camera in the sky. Twice a second (or when
// the camera has moved on) it rolls the cells within the view
// (`flock-spawns.ts`), keeps the nearest few that are out, and picks each
// new one's kind from the ground it gathers over; every frame it eases
// each flock's presence — arriving, leaving at the end of its stay or when
// the dusk, fog or rain drives it off, fading at the edge of view — points
// the roosting kinds home to a nearby nest at dusk, and steps them on.
// The terrain and the nests are injected, so it is testable without the
// stores. Allocates only when it re-rolls.

import type { IBirdConditions } from "../bird-conditions";
import { approach, smoothstep } from "../bird-math";
import { birdFloorAt, birdGroundAt, isWaterNear, type IBirdTerrainSamplers } from "../bird-ground";
import { listBirdKindDefinitions, pickBirdKind, type BirdGround } from "../bird-kinds";
import { advanceFlock, createFlock, type IFlockState, type TFloorSampler } from "./flock";
import { flockLifeRamp, flockSpawnsAlive, isFlockOut, type IFlockSpawn } from "./flock-spawns";

/** Flocks are kept within the view distance, held to this range (world units). */
export const FLOCK_DISTANCE_RANGE = [64, 160] as const satisfies readonly [number, number];
/** The most flocks in the sky at once (the nearest). */
export const MAX_FLOCKS = 6 as const satisfies number;
/** How often the cells are re-rolled, and how far the camera may move in between. */
export const FLOCK_REFRESH_SECONDS = 0.5 as const satisfies number;
export const FLOCK_REFRESH_DISTANCE = 16 as const satisfies number;
/** The most new flocks laid out per re-roll (each simulates a few seconds to start). */
export const MAX_NEW_FLOCKS_PER_REFRESH = 2 as const satisfies number;
/** Seconds a flock takes to fade fully in or out. */
export const FLOCK_FADE_SECONDS = 2.5 as const satisfies number;
/** How far from where it gathered a roosting flock looks for a nest to come home to. */
export const ROOST_SEARCH_RADIUS = 48 as const satisfies number;

export type TNestFinder = (x: number, z: number, radius: number) => readonly [number, number, number] | null;

export interface IFlockTrackerInput {
  readonly world_seed: number;
  readonly now_s: number;
  /** World seconds since the last update. */
  readonly dt: number;
  readonly camera_x: number;
  readonly camera_z: number;
  readonly view_distance: number;
  readonly conditions: IBirdConditions;
  readonly samplers: IBirdTerrainSamplers;
  readonly findNest: TNestFinder;
}

export interface IFlockTracker {
  /** The flocks in the sky now (the same array object while none came or went). */
  update(input: IFlockTrackerInput): readonly IFlockState[];
  reset(): void;
}

/** The radius flocks are kept within for a view distance. */
export function flockDistance(view_distance: number): number {
  return Math.min(FLOCK_DISTANCE_RANGE[1], Math.max(FLOCK_DISTANCE_RANGE[0], view_distance));
}

const COASTAL_GROUNDS: ReadonlySet<BirdGround> = new Set(
  listBirdKindDefinitions()
    .filter((kind) => kind.coastal)
    .flatMap((kind) => Object.keys(kind.grounds) as BirdGround[]),
);

/** The kind a spawn's flock is, from the ground it gathers over; undefined while that ground is unloaded. */
export function resolveFlockKind(spawn: IFlockSpawn, samplers: IBirdTerrainSamplers) {
  const ground = birdGroundAt(samplers, spawn.anchor_x, spawn.anchor_z);
  if (ground === null) {
    return undefined;
  }
  const near_water: boolean =
    COASTAL_GROUNDS.has(ground) && isWaterNear(samplers, spawn.anchor_x, spawn.anchor_z);
  return pickBirdKind(ground, spawn.kind_roll, { activity: "day", near_water });
}

function isFlockSettled(flock: IFlockState): boolean {
  for (const bird of flock.birds) {
    if (bird.settle < 1) {
      return false;
    }
  }
  return true;
}

export function createFlockTracker(): IFlockTracker {
  const flocks = new Map<string, IFlockState>();
  const wanted = new Set<string>();
  /** Spawns over ground no kind gathers on, not to be sampled again. */
  const barren = new Set<string>();
  /** Flocks that settled into their nest for the night (key → when their stay was up). */
  const roosted = new Map<string, number>();
  let list: IFlockState[] = [];
  let refreshed_at = -Infinity;
  let refreshed_x = 0;
  let refreshed_z = 0;
  // This frame's terrain, behind one sampler made once (no closure per frame)
  let samplers: IBirdTerrainSamplers | null = null;
  const floorAt: TFloorSampler = (x, z) => (samplers ? birdFloorAt(samplers, x, z) : null);

  const refresh = (input: IFlockTrackerInput): void => {
    const { camera_x, camera_z, now_s, conditions } = input;
    refreshed_at = now_s;
    refreshed_x = camera_x;
    refreshed_z = camera_z;
    wanted.clear();
    for (const [key, end_s] of roosted) {
      if (end_s <= now_s) {
        roosted.delete(key);
      }
    }
    // The roosting kinds look for a nest to come home to, twice a second until they find one
    if (conditions.roost > 0) {
      for (const flock of flocks.values()) {
        if (flock.kind.roosts && flock.nest === null) {
          flock.nest = input.findNest(flock.spawn.anchor_x, flock.spawn.anchor_z, ROOST_SEARCH_RADIUS);
        }
      }
    }
    if (conditions.cavern || conditions.day <= 0) {
      return;
    }
    const distance: number = flockDistance(input.view_distance);
    const candidates = flockSpawnsAlive(input.world_seed, camera_x, camera_z, distance, now_s)
      .filter((spawn) => !barren.has(spawn.key) && !roosted.has(spawn.key) && isFlockOut(spawn, conditions.day))
      .map((spawn) => ({ spawn, d: Math.hypot(spawn.anchor_x - camera_x, spawn.anchor_z - camera_z) }))
      .sort((a, b) => a.d - b.d);
    let created = 0;
    for (const { spawn } of candidates) {
      if (wanted.size >= MAX_FLOCKS) {
        break;
      }
      if (flocks.has(spawn.key)) {
        wanted.add(spawn.key);
        continue;
      }
      if (created >= MAX_NEW_FLOCKS_PER_REFRESH) {
        continue;
      }
      const kind = resolveFlockKind(spawn, input.samplers);
      if (kind === null) {
        barren.add(spawn.key);
      } else if (kind !== undefined) {
        flocks.set(spawn.key, createFlock(spawn, kind, now_s, floorAt));
        wanted.add(spawn.key);
        created++;
      }
    }
    if (barren.size > 512) {
      barren.clear();
    }
  };

  return {
    update(input) {
      const { now_s, camera_x, camera_z, conditions } = input;
      samplers = input.samplers;
      const count_before: number = flocks.size;
      if (
        now_s - refreshed_at >= FLOCK_REFRESH_SECONDS ||
        now_s < refreshed_at ||
        Math.hypot(camera_x - refreshed_x, camera_z - refreshed_z) >= FLOCK_REFRESH_DISTANCE
      ) {
        refresh(input);
      }
      const distance: number = flockDistance(input.view_distance);
      let changed: boolean = flocks.size !== count_before;
      for (const [key, flock] of flocks) {
        const out: boolean =
          wanted.has(key) && !conditions.cavern && isFlockOut(flock.spawn, conditions.day);
        const life: number = flockLifeRamp(flock.spawn, now_s);
        flock.leaving = !out || now_s > flock.spawn.end_s - 1;
        const d: number = Math.hypot(flock.target.x - camera_x, flock.target.z - camera_z);
        const edge: number = 1 - smoothstep(distance * 0.75, distance, d);
        const target: number = out ? Math.min(life, edge) : 0;
        flock.presence = approach(flock.presence, target, input.dt / FLOCK_FADE_SECONDS);
        flock.roost = flock.kind.roosts ? conditions.roost : 0;
        advanceFlock(flock, now_s, floorAt);
        const settled: boolean = isFlockSettled(flock);
        if (settled) {
          roosted.set(key, flock.spawn.end_s); // home for the night: not to be rolled out again
        }
        if ((flock.leaving && flock.presence <= 0) || settled) {
          flocks.delete(key);
          changed = true;
        }
      }
      if (changed) {
        list = [...flocks.values()];
      }
      return list;
    },
    reset() {
      flocks.clear();
      wanted.clear();
      barren.clear();
      roosted.clear();
      list = [];
      refreshed_at = -Infinity;
    },
  };
}
