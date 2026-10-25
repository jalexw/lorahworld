// bird-scarers.ts
//
// The players who scare the birds that came down: everyone in the world
// the birds are drawn for (the local player and the others alike, so a
// group another player flushes flies for everyone watching), read from the
// movement store's record into a pool of reused objects. Pure; allocates
// only when the pool grows.

import type { IBirdScarer } from "./perched/perch-tracker";

export interface IScarerMovement {
  readonly world: string;
  readonly position: readonly [number, number, number];
  readonly sprinting?: boolean;
}

export interface IBirdScarerPool {
  /** The scarers this frame (pooled objects). */
  readonly active: IBirdScarer[];
  readonly pool: IBirdScarer[];
}

export function createBirdScarerPool(): IBirdScarerPool {
  return { active: [], pool: [] };
}

/** Fill the pool's `active` list with the players in `world`. */
export function collectBirdScarers(
  movements: Readonly<Record<string, IScarerMovement>>,
  world: string | null,
  pool: IBirdScarerPool,
): readonly IBirdScarer[] {
  pool.active.length = 0;
  if (world === null) {
    return pool.active;
  }
  for (const uid in movements) {
    const movement = movements[uid]!;
    if (movement.world !== world) {
      continue;
    }
    const index: number = pool.active.length;
    const scarer: IBirdScarer = pool.pool[index] ?? { x: 0, y: 0, z: 0, sprinting: false };
    pool.pool[index] = scarer;
    scarer.x = movement.position[0];
    scarer.y = movement.position[1];
    scarer.z = movement.position[2];
    scarer.sprinting = movement.sprinting === true;
    pool.active.push(scarer);
  }
  return pool.active;
}
