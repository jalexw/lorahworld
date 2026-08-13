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
   * Unix timestamp (ms) this world's row was created at; defaults to the
   * insertion time (bigint, so it may surface as a string — coerce with
   * Number(...)). Rows predating the column were backfilled from
   * time_epoch_ms.
   */
  created_at_ms: ColumnType<
    string | number,
    string | number | undefined,
    string | number
  >;
}

export type WorldsTableRow = Selectable<LorahworldWorldsTable>;
export type NewWorldsTableRow = Insertable<LorahworldWorldsTable>;
export type WorldsTableRowUpdate = Updateable<LorahworldWorldsTable>;
