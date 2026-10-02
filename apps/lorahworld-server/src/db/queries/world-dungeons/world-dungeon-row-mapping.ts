// world-dungeon-row-mapping.ts
//
// Shared mapping between a `world_dungeons` row and the {@link WorldDungeon}
// record the rest of the server (and the dungeon world's game state) works
// with. Every query selects the same columns through
// {@link WORLD_DUNGEON_ROW_COLUMNS}.

import {
  createWorldDungeonSchema,
  type WorldDungeon,
} from "@lorahworld/common/Dungeons";
import { z } from "zod";

const worldDungeonSchema = createWorldDungeonSchema(z);

export const WORLD_DUNGEON_ROW_COLUMNS = [
  "world_id",
  "dungeon_type_id",
  "return_world_id",
  "return_position",
  "slain_spawn_ids",
  "cleared_at",
] as const;

/** A `world_dungeons` row as selected with {@link WORLD_DUNGEON_ROW_COLUMNS}. */
export interface ISelectedWorldDungeonRow {
  world_id: string;
  dungeon_type_id: string;
  return_world_id: string;
  return_position: unknown;
  slain_spawn_ids: unknown;
  cleared_at: Date | string | null;
}

// node-postgres parses jsonb columns to objects, but accept raw JSON strings
// too in case the driver is configured differently.
function parseJsonColumn(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

/** Validate a selected row into a {@link WorldDungeon}. */
export function parseWorldDungeonRow(row: ISelectedWorldDungeonRow): WorldDungeon {
  const parsed = worldDungeonSchema.safeParse({
    dungeon_type_id: row.dungeon_type_id,
    return_world_id: row.return_world_id,
    return_position: parseJsonColumn(row.return_position ?? null),
    slain_spawn_ids: parseJsonColumn(row.slain_spawn_ids ?? []),
    cleared: row.cleared_at !== null,
  });
  if (!parsed.success) {
    throw new TypeError(`Invalid dungeon stored for world '${row.world_id}'!`, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}
