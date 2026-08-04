import type { Kysely, Transaction } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import {
  createWorldDefinitionSchema,
  type WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import type { NewWorldsTableRow } from "@/db/tables/worlds";
import { z } from "zod";

const worldDefinitionSchema = createWorldDefinitionSchema(z);

export interface IEnsureWorldExistsOpts {
  id: string;
  name: string;
  terrain_generator: string;
}

/**
 * Insert the world row if it does not exist yet, then return the stored
 * definition. The database row wins over the provided defaults so an existing
 * world keeps the terrain generator it was created with.
 */
export default async function ensureWorldExists(
  db:
    | Kysely<LorahworldServerDatabaseTables>
    | Transaction<LorahworldServerDatabaseTables>,
  opts: IEnsureWorldExistsOpts,
): Promise<WorldDefinition> {
  const newWorldRow: NewWorldsTableRow = {
    id: opts.id,
    name: opts.name,
    terrain_generator: opts.terrain_generator,
  };
  await db
    .insertInto("worlds")
    .values(newWorldRow)
    .onConflict((oc) => oc.column("id").doNothing())
    .execute();

  const row = await db
    .selectFrom("worlds")
    .select(["id", "name", "terrain_generator", "time_epoch_ms"])
    .where("id", "=", opts.id)
    .executeTakeFirst();
  if (!row) {
    throw new Error(
      `Failed to load world '${opts.id}' immediately after ensuring it exists!`,
    );
  }

  const parsed = await worldDefinitionSchema.safeParseAsync({
    type: "world-definition",
    id: row.id,
    name: row.name,
    // terrain_generator predates NOT NULL enforcement in very old rows
    terrain_generator: row.terrain_generator ?? opts.terrain_generator,
    // bigint may surface as a string depending on the driver
    time_epoch_ms: Number(row.time_epoch_ms),
  } satisfies WorldDefinition);
  if (!parsed.success) {
    throw new TypeError(`Invalid world definition stored for '${opts.id}'!`, {
      cause: parsed.error,
    });
  }
  return parsed.data;
}
