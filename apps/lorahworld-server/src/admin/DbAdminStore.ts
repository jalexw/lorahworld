// DbAdminStore.ts
//
// Postgres-backed IAdminStore used in production; thin wrapper over the
// db/queries/admins queries. Admin checks run per privileged command (which
// are rare), so there is deliberately no caching to go stale after a grant is
// revoked.

import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import isAdmin from "@/db/queries/admins/isAdmin";
import listAdmins from "@/db/queries/admins/listAdmins";
import type { IAdminStore } from "@lorahworld/game-server/admin/IAdminStore";

export class DbAdminStore implements IAdminStore {
  private readonly db: Kysely<LorahworldServerDatabaseTables>;

  public constructor(db: Kysely<LorahworldServerDatabaseTables>) {
    this.db = db;
  }

  public isAdmin(uid: string): Promise<boolean> {
    return isAdmin(this.db, uid);
  }

  public list(): Promise<readonly string[]> {
    return listAdmins(this.db);
  }
}

export default DbAdminStore;
