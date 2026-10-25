// perch-spawns.ts
//
// Where a few birds come down to hop and peck: each small world cell rolls,
// per time slot, whether a group lands in it, the spot it lands on, how
// many birds and the dice for their kind — and when within the slot they
// land and leave (staggered per cell, so the groups never all swap at the
// slot's turn). From the world's seed and clock (`world-cell-rolls.ts`), so
// players together see the same birds on the same spot. Pure.

import {
  forEachCellNear,
  rollInRange,
  worldCellRoll,
  worldSlotAt,
  type IWorldCellGrid,
} from "../world-cell-rolls";

export const PERCH_GRID: IWorldCellGrid = { salt: 0x09e2_c4b1, cell_size: 14, slot_seconds: 90 };

/** The chance a cell has birds down in a slot, in clear daylight. */
export const PERCH_CHANCE = 0.3 as const satisfies number;
/** How many birds land together, inclusive range. */
export const PERCH_GROUP_SIZE = [2, 5] as const satisfies readonly [number, number];
/** The most of the slot a group's landing and leaving are staggered by, in seconds. */
export const PERCH_STAGGER_SECONDS = 15 as const satisfies number;

export interface IPerchSpawn {
  readonly key: string;
  readonly seed: number;
  /** The spot the group lands round. */
  readonly anchor_x: number;
  readonly anchor_z: number;
  /** When the group lands and leaves, in world seconds. */
  readonly start_s: number;
  readonly end_s: number;
  /** It lands while this is under the chance (see {@link isPerchOut}). */
  readonly presence_roll: number;
  readonly kind_roll: number;
  readonly count: number;
}

export function perchSpawnAt(world_seed: number, cell_x: number, cell_z: number, slot: number): IPerchSpawn {
  const roll = worldCellRoll(PERCH_GRID, world_seed, cell_x, cell_z, slot);
  const { random } = roll;
  const size: number = PERCH_GRID.cell_size;
  const presence_roll: number = random();
  const anchor_x: number = (cell_x + 0.2 + 0.6 * random()) * size;
  const anchor_z: number = (cell_z + 0.2 + 0.6 * random()) * size;
  const slot_start: number = slot * PERCH_GRID.slot_seconds;
  return {
    key: roll.key,
    seed: roll.seed,
    anchor_x,
    anchor_z,
    start_s: slot_start + random() * PERCH_STAGGER_SECONDS,
    end_s: slot_start + PERCH_GRID.slot_seconds - random() * PERCH_STAGGER_SECONDS,
    presence_roll,
    kind_roll: random(),
    count: rollInRange(random(), PERCH_GROUP_SIZE),
  };
}

/** Whether a rolled group is down given the day's share of birds. */
export function isPerchOut(spawn: IPerchSpawn, day_share: number): boolean {
  return spawn.presence_roll < PERCH_CHANCE * day_share;
}

/** Every rolled group of the slot at `now_s` whose cell comes within `radius` of (x, z) and that is down then. */
export function perchSpawnsNear(
  world_seed: number,
  x: number,
  z: number,
  radius: number,
  now_s: number,
): IPerchSpawn[] {
  const slot: number = worldSlotAt(PERCH_GRID, now_s);
  const found: IPerchSpawn[] = [];
  forEachCellNear(PERCH_GRID, x, z, radius, (cell_x, cell_z) => {
    const spawn = perchSpawnAt(world_seed, cell_x, cell_z, slot);
    if (spawn.start_s <= now_s && now_s < spawn.end_s) {
      found.push(spawn);
    }
  });
  return found;
}
