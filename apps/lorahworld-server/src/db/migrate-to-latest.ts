import type { Kysely } from "@schemavaults/dbh";
import migrate from "@schemavaults/dbh/migrate";
import { exists } from "fs/promises"

export default async function migrateToLatest(
  db: Kysely<any>
) {
  const migrationFolder = process.env.MIGRATIONS_DIRECTORY;
  if (typeof migrationFolder !== 'string' || !migrationFolder) {
    throw new TypeError("Missing environment variables 'MIGRATIONS_DIRECTORY'")
  }
  if (!(await exists(migrationFolder))) {
    throw new Error("Failed to resolve migrations directory from path specified by environment variable 'MIGRATIONS_DIRECTORY'")
  }
  return await migrate({
    db,
    migrationFolder
  })
}
