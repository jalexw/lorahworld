import {
  createPersistedCharacterStateSchema,
  type PersistedCharacterState,
} from "@lorahworld/common/player";
import { z } from "zod";

const persistedCharacterStateSchema = createPersistedCharacterStateSchema(z);

export interface ISelectedCharacterStateRow {
  character_id: string;
  inventory: unknown;
  stats: unknown;
  equipment: unknown;
  skills: unknown;
  health: number | null;
  mana: number | null;
  world_id: string | null;
  position: unknown;
  /** Absent in rows selected before the column existed (tests). */
  tutorial?: unknown;
  /** Absent in rows selected before the column existed (tests). */
  dungeons_cleared?: unknown;
  /** Absent in rows selected before the column existed (tests). */
  spawn_points?: unknown;
  /** Absent in rows selected before the column existed (tests). */
  quests?: unknown;
}

// node-postgres parses jsonb columns to objects, but accept raw JSON strings
// too in case the driver is configured differently.
function parseJsonColumn(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

/**
 * Validate a character_states row into the shared persisted state shape.
 * Throws when the stored documents are not what the current schema expects
 * (e.g. an item type that no longer exists); callers treat that as "nothing
 * persisted" rather than refusing the join.
 */
export function characterStateFromRow(
  row: ISelectedCharacterStateRow,
): PersistedCharacterState {
  const position: unknown = parseJsonColumn(row.position);
  const tutorial: unknown = parseJsonColumn(row.tutorial ?? null);
  const dungeons_cleared: unknown = parseJsonColumn(row.dungeons_cleared ?? null);
  const spawn_points: unknown = parseJsonColumn(row.spawn_points ?? null);
  const quests: unknown = parseJsonColumn(row.quests ?? null);
  const parsed = persistedCharacterStateSchema.safeParse({
    inventory: parseJsonColumn(row.inventory),
    stats: parseJsonColumn(row.stats),
    equipment: parseJsonColumn(row.equipment ?? null),
    skills: parseJsonColumn(row.skills ?? null),
    vitals:
      row.health !== null && row.mana !== null
        ? { health: row.health, mana: row.mana }
        : null,
    location:
      row.world_id !== null && position !== null
        ? { world_id: row.world_id, position }
        : null,
    ...(tutorial !== null ? { tutorial } : {}),
    ...(dungeons_cleared !== null ? { dungeons_cleared } : {}),
    ...(spawn_points !== null ? { spawn_points } : {}),
    ...(quests !== null ? { quests } : {}),
  });
  if (!parsed.success) {
    throw new TypeError(
      `Invalid character state stored for character '${row.character_id}'!`,
      { cause: parsed.error },
    );
  }
  return parsed.data;
}

export default characterStateFromRow;
