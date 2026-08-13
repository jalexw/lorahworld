// world-row-mapping.ts
//
// Shared mapping between a `worlds` row and the {@link WorldDefinition} the
// rest of the server works with. Every world query selects the same columns
// through {@link WORLD_ROW_COLUMNS} so a new column only has to be handled
// here.

import {
  createWorldDefinitionSchema,
  type WorldDefinition,
  type WorldTimeOverride,
} from "@lorahworld/common/WorldDefinition";
import { z } from "zod";

const worldDefinitionSchema = createWorldDefinitionSchema(z);

export const WORLD_ROW_COLUMNS = [
  "id",
  "name",
  "terrain_generator",
  "time_epoch_ms",
  "time_override_phase",
  "time_override_at_ms",
  "time_override_by_uid",
  "created_at_ms",
] as const;

/** A `worlds` row as selected with {@link WORLD_ROW_COLUMNS}. */
export interface ISelectedWorldRow {
  id: string;
  name: string;
  terrain_generator: string | null;
  // bigint columns may surface as a string depending on the driver
  time_epoch_ms: string | number;
  time_override_phase: number | null;
  time_override_at_ms: string | number | null;
  time_override_by_uid: string | null;
  created_at_ms: string | number;
}

/**
 * The world's last manual time override, or null when its time has never been
 * set (or the override columns are only half-populated, which would be a
 * corrupt row — the world then falls back to its original epoch).
 */
export function toWorldTimeOverride(
  row: Pick<
    ISelectedWorldRow,
    "time_override_phase" | "time_override_at_ms" | "time_override_by_uid"
  >,
): WorldTimeOverride | null {
  if (row.time_override_phase === null || row.time_override_at_ms === null) {
    return null;
  }
  return {
    phase: Number(row.time_override_phase),
    applied_at_ms: Number(row.time_override_at_ms),
    applied_by_uid: row.time_override_by_uid,
  };
}

export interface IParseWorldRowOpts {
  /** Used when a very old row predates NOT NULL enforcement on the generator. */
  fallback_terrain_generator?: string;
}

/** Validate a selected row into a {@link WorldDefinition}. */
export function parseWorldRow(
  row: ISelectedWorldRow,
  opts: IParseWorldRowOpts = {},
): WorldDefinition {
  const parsed = worldDefinitionSchema.safeParse({
    type: "world-definition",
    id: row.id,
    name: row.name,
    terrain_generator:
      row.terrain_generator ?? opts.fallback_terrain_generator ?? null,
    // bigint may surface as a string depending on the driver
    time_epoch_ms: Number(row.time_epoch_ms),
    time_override: toWorldTimeOverride(row),
  });
  if (!parsed.success) {
    throw new TypeError(`Invalid world definition stored for '${row.id}'!`, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}

/**
 * A stored world plus the row metadata that lives outside the
 * {@link WorldDefinition} (which the world workers carry around and therefore
 * stays lean).
 */
export interface IStoredWorld {
  world: WorldDefinition;
  /** Unix timestamp (ms) the world's row was created at. */
  created_at_ms: number;
}

/** Validate a selected row into a {@link IStoredWorld}. */
export function parseStoredWorldRow(
  row: ISelectedWorldRow,
  opts: IParseWorldRowOpts = {},
): IStoredWorld {
  return {
    world: parseWorldRow(row, opts),
    // bigint may surface as a string depending on the driver
    created_at_ms: Number(row.created_at_ms),
  };
}
