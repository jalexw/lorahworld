import type { ColumnType, Insertable, Selectable, Updateable } from "@schemavaults/dbh";

/**
 * One row per user allowed to run privileged commands (e.g. `setTime`). A user
 * is an admin exactly when their uid appears here.
 */
export interface AdminsTable {
  /** uid of the admin user (sign-in identity, not a character) */
  uid: string;
  /** Free-form note about where this admin came from (e.g. env seeding) */
  note: ColumnType<string | null, string | null | undefined, string | null>;
  created_at: ColumnType<Date, string | undefined, never>;
}

export type AdminsTableRow = Selectable<AdminsTable>;
export type NewAdminsTableRow = Insertable<AdminsTable>;
export type AdminsTableRowUpdate = Updateable<AdminsTable>;
