import type { ColumnType, Insertable, Nullable, Selectable, Updateable } from "@schemavaults/dbh";

export interface LorahworldWorldsTable {
  id: string;
  name: string;
  terrain_generator: Nullable<string>;
  /**
   * Unix timestamp (ms) this world's clock started at; defaults to the row's
   * creation time. Postgres bigint may surface as a string depending on the
   * driver, so readers must coerce with Number(...).
   */
  time_epoch_ms: ColumnType<string | number, string | number | undefined, string | number>;
  /**
   * Daylight cycle phase in [0, 1) an admin last set this world's time to, or
   * null if its time has never been manually overridden.
   */
  time_override_phase: ColumnType<
    number | null,
    number | null | undefined,
    number | null
  >;
  /**
   * Unix timestamp (ms) the last manual time override was applied at (bigint,
   * so it may surface as a string — coerce with Number(...)).
   */
  time_override_at_ms: ColumnType<
    string | number | null,
    string | number | null | undefined,
    string | number | null
  >;
  /** uid of the admin that applied the last manual time override. */
  time_override_by_uid: ColumnType<
    string | null,
    string | null | undefined,
    string | null
  >;
  /**
   * Per-world mob spawning setting: 'standard' spawns every mob on the
   * normal interval, 'peaceful' only the passive animals, 'no-mobs' none at
   * all. Defaults to 'standard' in the database, so inserts may omit it.
   */
  mob_spawning: ColumnType<string, string | undefined, string>;
  /**
   * Per-world mob despawning setting: 'distant' culls mobs left far from
   * every player, 'never' keeps them until killed. Defaults to 'distant' in
   * the database, so inserts may omit it.
   */
  mob_despawning: ColumnType<string, string | undefined, string>;
  /**
   * Per-second friction on players' horizontal velocity while on the ground
   * (0 = frictionless). Defaults to 11 in the database, so inserts may omit
   * it. Postgres double precision may surface as a string depending on the
   * driver, so readers coerce with Number(...).
   */
  ground_friction: ColumnType<
    string | number,
    string | number | undefined,
    string | number
  >;
  /** Per-second friction while airborne; defaults to 1.9 (see above). */
  air_friction: ColumnType<
    string | number,
    string | number | undefined,
    string | number
  >;
  /**
   * Per-world atmosphere type: 'overworld' (open sky, day/night cycle,
   * weather), 'fair' (the same sky, only ever clear or partly cloudy — the
   * tutorial world's, migration 00027) or 'cavern' (dark cave everywhere, no
   * daylight, no weather).
   * Defaults to 'overworld' in the database, so inserts may omit it.
   */
  atmosphere: ColumnType<string, string | undefined, string>;
  /**
   * Per-world inventory-on-death rule: 'keep_all' (nothing lost),
   * 'drop_all' (everything spills out where the player fell) or
   * 'keep_equipment' (resources spill out, gear stays). Defaults to
   * 'keep_all' in the database, so inserts may omit it.
   */
  inventory_on_death: ColumnType<string, string | undefined, string>;
  /**
   * Per-world dungeon portal setting: 'enabled' (rifts to dungeons open near
   * players now and then) or 'disabled'. Defaults to 'disabled' in the
   * database, so inserts may omit it.
   */
  dungeon_portals: ColumnType<string, string | undefined, string>;
  /**
   * Per-world building setting: 'enabled' (players place and break blocks,
   * till and sow) or 'disabled' (a dungeon world's). Defaults to 'enabled'
   * in the database, so inserts may omit it.
   */
  building: ColumnType<string, string | undefined, string>;
  /**
   * Per-world PvP setting: 'enabled' (players' strikes and damaging
   * projectiles wound each other) or 'disabled' (the tutorial world's).
   * Defaults to 'enabled' in the database, so inserts may omit it.
   */
  pvp: ColumnType<string, string | undefined, string>;
}

export type WorldsTableRow = Selectable<LorahworldWorldsTable>;
export type NewWorldsTableRow = Insertable<LorahworldWorldsTable>;
export type WorldsTableRowUpdate = Updateable<LorahworldWorldsTable>;
