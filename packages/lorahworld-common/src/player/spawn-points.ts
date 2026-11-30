// spawn-points.ts
//
// A character's spawn points: the bed they last made theirs in each world
// they sleep in (see `@/Blocks/bed-block-types.ts`), as that world's id and
// the bed's cell. Persisted with the character
// (`PersistedCharacterState.spawn_points`) and carried whole in the game
// state of whichever world they are in (`player_spawn_points`), which only
// reads and writes its own world's entry — so a bed in the overworld is
// still there after a dungeon. A spawn point whose bed has since gone is
// dropped the next time it is needed.

import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema, type BlockCellPosition } from "@/Blocks/Block";

/** At most this many worlds' beds are remembered; the oldest go first. */
export const MAX_PLAYER_SPAWN_POINTS = 32 as const satisfies number;

export function createPlayerSpawnPointSchema(z: typeof zod) {
  return z
    .object({
      world_id: createWorldIdSchema(z),
      /** The bed's cell. */
      cell: createBlockCellPositionSchema(z),
    })
    .required({ world_id: true, cell: true })
    .strict();
}

export function createPlayerSpawnPointsSchema(z: typeof zod) {
  return z.array(createPlayerSpawnPointSchema(z)).max(MAX_PLAYER_SPAWN_POINTS);
}

export interface IPlayerSpawnPoint {
  world_id: string;
  cell: BlockCellPosition;
}

/** A player's bed in a world, or null for none. */
export function findSpawnPointInWorld(
  spawn_points: readonly IPlayerSpawnPoint[],
  world_id: string,
): IPlayerSpawnPoint | null {
  return spawn_points.find((point) => point.world_id === world_id) ?? null;
}

/**
 * The list with this world's entry replaced (most recent last) or, for a
 * null cell, removed; never longer than {@link MAX_PLAYER_SPAWN_POINTS}.
 */
export function withSpawnPointInWorld(
  spawn_points: readonly IPlayerSpawnPoint[],
  world_id: string,
  cell: BlockCellPosition | null,
): IPlayerSpawnPoint[] {
  const others: IPlayerSpawnPoint[] = spawn_points
    .filter((point) => point.world_id !== world_id)
    .map((point) => ({ world_id: point.world_id, cell: [...point.cell] as BlockCellPosition }));
  if (cell === null) {
    return others;
  }
  const next = [...others, { world_id, cell: [cell[0], cell[1], cell[2]] as BlockCellPosition }];
  return next.slice(Math.max(0, next.length - MAX_PLAYER_SPAWN_POINTS));
}

/** A copy of a list read off the wire or the database (one entry per world). */
export function normalizePlayerSpawnPoints(
  spawn_points: readonly IPlayerSpawnPoint[],
): IPlayerSpawnPoint[] {
  let next: IPlayerSpawnPoint[] = [];
  for (const point of spawn_points) {
    next = withSpawnPointInWorld(next, point.world_id, point.cell);
  }
  return next;
}
