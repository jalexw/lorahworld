// world-row-mapping.ts
//
// Shared mapping between a `worlds` row and the {@link WorldDefinition} the
// rest of the server works with. Every world query selects the same columns
// through {@link WORLD_ROW_COLUMNS} so a new column only has to be handled
// here.

import {
  createWorldDefinitionSchema,
  DEFAULT_BUILDING_SETTING,
  DEFAULT_INVENTORY_ON_DEATH_SETTING,
  DEFAULT_MOB_DESPAWNING_SETTING,
  DEFAULT_MOB_SPAWNING_SETTING,
  DEFAULT_PVP_SETTING,
  DEFAULT_WORLD_MOVEMENT_FRICTION,
  type WorldDefinition,
  type WorldTimeOverride,
} from "@lorahworld/common/WorldDefinition";
import { z } from "zod";
import { DEFAULT_ATMOSPHERE_TYPE_ID } from "@lorahworld/common/Atmosphere";

const worldDefinitionSchema = createWorldDefinitionSchema(z);

export const WORLD_ROW_COLUMNS = [
  "id",
  "name",
  "terrain_generator",
  "time_epoch_ms",
  "time_override_phase",
  "time_override_at_ms",
  "time_override_by_uid",
  "mob_spawning",
  "mob_despawning",
  "ground_friction",
  "air_friction",
  "atmosphere",
  "inventory_on_death",
  "dungeon_portals",
  "building",
  "pvp",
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
  // NOT NULL DEFAULT 'standard' since migration 00009; null tolerated for
  // rows read before the migration has been applied
  mob_spawning: string | null;
  // NOT NULL DEFAULT 'distant' since migration 00012; null tolerated for
  // rows read before the migration has been applied
  mob_despawning: string | null;
  // NOT NULL with defaults since migration 00011; null tolerated for rows
  // read before the migration has been applied. double precision may
  // surface as a string depending on the driver.
  ground_friction: string | number | null;
  air_friction: string | number | null;
  // NOT NULL DEFAULT 'overworld' since migration 00013; null tolerated for
  // rows read before the migration has been applied
  atmosphere: string | null;
  // NOT NULL DEFAULT 'keep_all' since migration 00015; null tolerated for
  // rows read before the migration has been applied
  inventory_on_death: string | null;
  // NOT NULL DEFAULT 'disabled' since migration 00020; null tolerated for
  // rows read before the migration has been applied
  dungeon_portals: string | null;
  // NOT NULL DEFAULT 'enabled' since migration 00023; null tolerated for
  // rows read before the migration has been applied
  building: string | null;
  // NOT NULL DEFAULT 'enabled' since migration 00028; null tolerated for
  // rows read before the migration has been applied
  pvp: string | null;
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
    mob_spawning: row.mob_spawning ?? DEFAULT_MOB_SPAWNING_SETTING,
    mob_despawning: row.mob_despawning ?? DEFAULT_MOB_DESPAWNING_SETTING,
    ground_friction:
      row.ground_friction === null
        ? DEFAULT_WORLD_MOVEMENT_FRICTION.ground_friction
        : Number(row.ground_friction),
    air_friction:
      row.air_friction === null
        ? DEFAULT_WORLD_MOVEMENT_FRICTION.air_friction
        : Number(row.air_friction),
    atmosphere: row.atmosphere ?? DEFAULT_ATMOSPHERE_TYPE_ID,
    inventory_on_death:
      row.inventory_on_death ?? DEFAULT_INVENTORY_ON_DEATH_SETTING,
    dungeon_portals: row.dungeon_portals ?? "disabled",
    building: row.building ?? DEFAULT_BUILDING_SETTING,
    pvp: row.pvp ?? DEFAULT_PVP_SETTING,
  });
  if (!parsed.success) {
    throw new TypeError(`Invalid world definition stored for '${row.id}'!`, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}
