// world-cell-rolls.ts
//
// The dice every bird effect rolls: the world is cut into square cells and
// time into slots, and each (cell, slot) gets its own seed from the world's
// seed, so whether a flock gathers, a few birds land or a colony of bats
// flits about there — and where, when and how many — is the same on every
// client in the world. The effects only choose which cells to look at
// (those round the camera). Pure.

import { atmosphereHash, seededStream } from "../atmosphere/atmosphere-hash";

/** One (cell, slot) of one effect's grid: its key, seed and dice. */
export interface IWorldCellRoll {
  /** `cell_x,cell_z,slot` — stable, for keeping state per roll. */
  readonly key: string;
  readonly cell_x: number;
  readonly cell_z: number;
  readonly slot: number;
  readonly seed: number;
  /** A stream of fractions in [0, 1) from the seed (draw them in a fixed order). */
  readonly random: () => number;
}

export interface IWorldCellGrid {
  /** Decorrelates one effect's dice from another's. */
  readonly salt: number;
  /** The cells' side, in world units. */
  readonly cell_size: number;
  /** The slots' length, in world seconds. */
  readonly slot_seconds: number;
}

export function worldCellRoll(
  grid: IWorldCellGrid,
  world_seed: number,
  cell_x: number,
  cell_z: number,
  slot: number,
): IWorldCellRoll {
  const seed: number = atmosphereHash(world_seed ^ grid.salt, cell_x, cell_z, slot);
  return {
    key: `${cell_x},${cell_z},${slot}`,
    cell_x,
    cell_z,
    slot,
    seed,
    random: seededStream(seed),
  };
}

/** The time slot a moment of the world's clock falls in. */
export function worldSlotAt(grid: IWorldCellGrid, time_s: number): number {
  return Math.floor(time_s / grid.slot_seconds);
}

/**
 * Every cell whose square comes within `radius` of (x, z), visited with
 * its cell coordinates. No allocation per cell.
 */
export function forEachCellNear(
  grid: IWorldCellGrid,
  x: number,
  z: number,
  radius: number,
  visit: (cell_x: number, cell_z: number) => void,
): void {
  const size: number = grid.cell_size;
  const min_x: number = Math.floor((x - radius) / size);
  const max_x: number = Math.floor((x + radius) / size);
  const min_z: number = Math.floor((z - radius) / size);
  const max_z: number = Math.floor((z + radius) / size);
  for (let cell_x = min_x; cell_x <= max_x; cell_x++) {
    // The square's nearest point to (x, z)
    const nx: number = Math.min(Math.max(x, cell_x * size), (cell_x + 1) * size);
    for (let cell_z = min_z; cell_z <= max_z; cell_z++) {
      const nz: number = Math.min(Math.max(z, cell_z * size), (cell_z + 1) * size);
      if (Math.hypot(nx - x, nz - z) <= radius) {
        visit(cell_x, cell_z);
      }
    }
  }
}

/** A whole number in [min, max] from a fraction in [0, 1). */
export function rollInRange(fraction: number, [min, max]: readonly [number, number]): number {
  return min + Math.min(max - min, Math.floor(fraction * (max - min + 1)));
}

/** A number between min and max from a fraction in [0, 1). */
export function lerpRange(fraction: number, [min, max]: readonly [number, number]): number {
  return min + fraction * (max - min);
}
