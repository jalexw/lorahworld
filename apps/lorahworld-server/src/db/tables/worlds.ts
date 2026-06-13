import type { Insertable, Nullable, Selectable, Updateable } from "@schemavaults/dbh";

export interface LorahworldWorldsTable {
  id: string;
  name: string;
  terrain_generator: Nullable<string>;
}

export type WorldsTableRow = Selectable<LorahworldWorldsTable>;
export type NewWorldsTableRow = Insertable<LorahworldWorldsTable>;
export type WorldsTableRowUpdate = Updateable<LorahworldWorldsTable>;
