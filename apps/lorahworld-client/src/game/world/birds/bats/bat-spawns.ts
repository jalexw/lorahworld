// bat-spawns.ts
//
// Where bats flit about: each world cell rolls, per time slot, whether a
// little colony is out over it, the spot it circles, how many bats, how
// high and how widely they fly, and when within the slot they come and go
// (staggered per cell). Two grids: over the land at night, broad cells
// with colonies here and there; underground, small cells round the
// camera, nearly all with a bat or two, low under the cave's roof. From
// the world's seed and clock (`world-cell-rolls.ts`), so players together
// see the same bats. Pure.

import {
  forEachCellNear,
  lerpRange,
  rollInRange,
  worldCellRoll,
  worldSlotAt,
  type IWorldCellGrid,
} from "../world-cell-rolls";

export interface IBatGrid extends IWorldCellGrid {
  /** The chance a cell has a colony out, at full night (or underground). */
  readonly chance: number;
  readonly colony_size: readonly [number, number];
  /** How high over the floor they fly, and how far round their spot they wander. */
  readonly height: readonly [number, number];
  readonly radius: readonly [number, number];
  /** Colonies are kept within this of the camera. */
  readonly distance: number;
}

export const OVERWORLD_BAT_GRID: IBatGrid = {
  salt: 0x0ba7_51e5,
  cell_size: 40,
  slot_seconds: 75,
  chance: 0.35,
  colony_size: [2, 5],
  height: [3, 8],
  radius: [4, 8],
  distance: 64,
};

export const CAVERN_BAT_GRID: IBatGrid = {
  salt: 0x0ca7_e5ba,
  cell_size: 14,
  slot_seconds: 45,
  chance: 0.65,
  colony_size: [1, 3],
  height: [1.6, 3.2],
  radius: [2, 3.5],
  distance: 26,
};

/** How long a colony takes to come and go, and the most its coming and going are staggered by. */
export const BAT_FADE_SECONDS = 2 as const satisfies number;
const BAT_STAGGER_SECONDS = 10;

export interface IBatColonySpawn {
  readonly key: string;
  readonly seed: number;
  readonly anchor_x: number;
  readonly anchor_z: number;
  readonly start_s: number;
  readonly end_s: number;
  readonly presence_roll: number;
  readonly kind_roll: number;
  readonly count: number;
  readonly height: number;
  readonly radius: number;
}

export function batColonyAt(
  grid: IBatGrid,
  world_seed: number,
  cell_x: number,
  cell_z: number,
  slot: number,
): IBatColonySpawn {
  const roll = worldCellRoll(grid, world_seed, cell_x, cell_z, slot);
  const { random } = roll;
  const presence_roll: number = random();
  const anchor_x: number = (cell_x + 0.15 + 0.7 * random()) * grid.cell_size;
  const anchor_z: number = (cell_z + 0.15 + 0.7 * random()) * grid.cell_size;
  const slot_start: number = slot * grid.slot_seconds;
  return {
    key: roll.key,
    seed: roll.seed,
    anchor_x,
    anchor_z,
    start_s: slot_start + random() * BAT_STAGGER_SECONDS,
    end_s: slot_start + grid.slot_seconds - random() * BAT_STAGGER_SECONDS,
    presence_roll,
    kind_roll: random(),
    count: rollInRange(random(), grid.colony_size),
    height: lerpRange(random(), grid.height),
    radius: lerpRange(random(), grid.radius),
  };
}

/** Whether a rolled colony is out given how far the night (and the weather) lets them out. */
export function isBatColonyOut(grid: IBatGrid, spawn: IBatColonySpawn, night_share: number): boolean {
  return spawn.presence_roll < grid.chance * night_share;
}

/** How far through coming (rising to 1) or going (falling to 0) a colony is. */
export function batColonyRamp(spawn: IBatColonySpawn, now_s: number): number {
  return Math.max(0, Math.min(1, (now_s - spawn.start_s) / BAT_FADE_SECONDS, (spawn.end_s - now_s) / BAT_FADE_SECONDS));
}

/** The slot's colonies whose cells come within the grid's distance of (x, z), out at `now_s`'s time of the slot. */
export function batColoniesNear(grid: IBatGrid, world_seed: number, x: number, z: number, now_s: number): IBatColonySpawn[] {
  const slot: number = worldSlotAt(grid, now_s);
  const found: IBatColonySpawn[] = [];
  forEachCellNear(grid, x, z, grid.distance, (cell_x, cell_z) => {
    const spawn = batColonyAt(grid, world_seed, cell_x, cell_z, slot);
    if (spawn.start_s <= now_s && now_s < spawn.end_s) {
      found.push(spawn);
    }
  });
  return found;
}
