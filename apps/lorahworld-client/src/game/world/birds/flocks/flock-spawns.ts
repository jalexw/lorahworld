// flock-spawns.ts
//
// Where and when flocks gather: each world cell rolls, per time slot,
// whether a flock wheels over it, the spot it gathers over, when it
// arrives and leaves (staggered per cell, so a new slot never swaps every
// flock at once), and the dice for its kind, size and height. Rolled from
// the world's seed and clock only (`world-cell-rolls.ts`), so players
// standing together see the same flocks. Whether a rolled flock is out at
// all also depends on the day (`bird-conditions.ts`): as the day's share
// falls — dusk, fog — the flocks with the highest roll leave first. Pure.

import {
  forEachCellNear,
  lerpRange,
  worldCellRoll,
  worldSlotAt,
  type IWorldCellGrid,
} from "../world-cell-rolls";

export const FLOCK_GRID: IWorldCellGrid = { salt: 0x0f10_c0b1, cell_size: 64, slot_seconds: 150 };

/** The chance a cell holds a flock in a slot, in clear daylight. */
export const FLOCK_CHANCE = 0.5 as const satisfies number;
/** Arrivals are spread over this share of the slot. */
export const FLOCK_START_SPREAD = 0.5 as const satisfies number;
/** How long a flock stays, inclusive range of world seconds. */
export const FLOCK_LIFE_SECONDS = [90, 150] as const satisfies readonly [number, number];
/** How long a flock takes to arrive, and to leave. */
export const FLOCK_ARRIVAL_SECONDS = 8 as const satisfies number;

export interface IFlockSpawn {
  readonly key: string;
  readonly seed: number;
  /** The spot it gathers over (its path wanders round it). */
  readonly anchor_x: number;
  readonly anchor_z: number;
  /** When it arrives and leaves, in world seconds. */
  readonly start_s: number;
  readonly end_s: number;
  /** It is out while this is under the chance (see {@link isFlockOut}). */
  readonly presence_roll: number;
  readonly kind_roll: number;
  readonly size_roll: number;
  readonly height_roll: number;
}

/** The flock a cell may hold in a slot (whether it does is {@link isFlockOut}). */
export function flockSpawnAt(world_seed: number, cell_x: number, cell_z: number, slot: number): IFlockSpawn {
  const roll = worldCellRoll(FLOCK_GRID, world_seed, cell_x, cell_z, slot);
  const { random } = roll;
  const size: number = FLOCK_GRID.cell_size;
  const presence_roll: number = random();
  const anchor_x: number = (cell_x + 0.15 + 0.7 * random()) * size;
  const anchor_z: number = (cell_z + 0.15 + 0.7 * random()) * size;
  const start_s: number = (slot + FLOCK_START_SPREAD * random()) * FLOCK_GRID.slot_seconds;
  const end_s: number = start_s + lerpRange(random(), FLOCK_LIFE_SECONDS);
  return {
    key: roll.key,
    seed: roll.seed,
    anchor_x,
    anchor_z,
    start_s,
    end_s,
    presence_roll,
    kind_roll: random(),
    size_roll: random(),
    height_roll: random(),
  };
}

/** Whether a rolled flock is out given the day's share of birds (fewer as it falls). */
export function isFlockOut(spawn: IFlockSpawn, day_share: number): boolean {
  return spawn.presence_roll < FLOCK_CHANCE * day_share;
}

/** How far through arriving (rising to 1) or leaving (falling to 0) a flock is at a moment. */
export function flockLifeRamp(spawn: IFlockSpawn, now_s: number): number {
  const arriving: number = (now_s - spawn.start_s) / FLOCK_ARRIVAL_SECONDS;
  const leaving: number = (spawn.end_s - now_s) / FLOCK_ARRIVAL_SECONDS;
  return Math.max(0, Math.min(1, arriving, leaving));
}

/**
 * Every rolled flock whose cell comes within `radius` of (x, z) and that is
 * in the sky at `now_s` (this slot's, and the last slot's still staying).
 */
export function flockSpawnsAlive(
  world_seed: number,
  x: number,
  z: number,
  radius: number,
  now_s: number,
): IFlockSpawn[] {
  const slot: number = worldSlotAt(FLOCK_GRID, now_s);
  const alive: IFlockSpawn[] = [];
  forEachCellNear(FLOCK_GRID, x, z, radius, (cell_x, cell_z) => {
    for (let s = slot - 1; s <= slot; s++) {
      const spawn = flockSpawnAt(world_seed, cell_x, cell_z, s);
      if (spawn.start_s <= now_s && now_s < spawn.end_s) {
        alive.push(spawn);
      }
    }
  });
  return alive;
}
