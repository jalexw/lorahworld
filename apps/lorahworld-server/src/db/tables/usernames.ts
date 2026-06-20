import type { Insertable, Selectable, Updateable } from "@schemavaults/dbh";

export interface UsernamesTable {
  uid: string;
  username: string;
}

export type UsernamesTableRow = Selectable<UsernamesTable>;
export type NewUsernamesTableRow = Insertable<UsernamesTable>;
export type UsernamesTableRowUpdate = Updateable<UsernamesTable>;
