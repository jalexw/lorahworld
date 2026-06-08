import { SchemaVaultsPostgresAdapter } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "./tables";

export class DBH extends SchemaVaultsPostgresAdapter<LorahworldServerDatabaseTables> {
  public constructor(opts: ConstructorParameters<typeof SchemaVaultsPostgresAdapter>[0]) {
    super(opts);
  }
}

export default DBH;
