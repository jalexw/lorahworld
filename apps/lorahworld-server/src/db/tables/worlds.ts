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
}

export type WorldsTableRow = Selectable<LorahworldWorldsTable>;
export type NewWorldsTableRow = Insertable<LorahworldWorldsTable>;
export type WorldsTableRowUpdate = Updateable<LorahworldWorldsTable>;
