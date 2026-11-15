// createDungeonWorld.ts
//
// Stores a brand new dungeon world: its `worlds` row and its
// `world_dungeons` row, in one transaction. Called the first time someone
// steps through a rift into a dungeon that does not exist yet; the world
// boots from these rows on the join that follows, like any unloaded world.
// World names are unique, so a dungeon whose name is somehow taken is
// stored under its id instead. A dungeon world whose id is already taken
// (two adventurers stepping through at once) is left as it is.

import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import createWorld, { type TCreateWorldResult } from "@/db/queries/worlds/createWorld";

import type { ICreateDungeonWorldOpts } from "@lorahworld/game-server/storage/world-storage-types";

export type { ICreateDungeonWorldOpts };

/** The dungeon world stored, or null when its id was already taken. */
export default async function createDungeonWorld(
  db: Kysely<LorahworldServerDatabaseTables>,
  { world, dungeon }: ICreateDungeonWorldOpts,
): Promise<WorldDefinition | null> {
  return await db.transaction().execute(async (trx) => {
    let result: TCreateWorldResult = await createWorld(trx, world);
    if ("taken" in result && result.taken === "name") {
      result = await createWorld(trx, { ...world, name: world.id });
    }
    if ("taken" in result) {
      return null;
    }
    await trx
      .insertInto("world_dungeons")
      .values({
        world_id: world.id,
        dungeon_type_id: dungeon.dungeon_type_id,
        return_world_id: dungeon.return_world_id,
        return_position: dungeon.return_position
          ? JSON.stringify(dungeon.return_position)
          : null,
        slain_spawn_ids: JSON.stringify(dungeon.slain_spawn_ids),
        cleared_at: dungeon.cleared ? new Date().toISOString() : null,
      })
      .execute();
    return result.created;
  });
}
