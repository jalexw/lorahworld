// DbGameServerStorage.ts
//
// The game server's storage (`@lorahworld/game-server`'s IGameServerStorage)
// over Postgres: each operation is one of the query modules under
// db/queries/, bound to the database handle.

import type { Kysely } from "@schemavaults/dbh";
import type {
  IGameServerStorage,
} from "@lorahworld/game-server/storage/IGameServerStorage";
import type { LorahworldServerDatabaseTables } from "@/db/tables";
import DbAdminStore from "@/admin/DbAdminStore";
import DbCharacterStateStore from "@/characters/DbCharacterStateStore";
import DbCharacterStore from "@/characters/DbCharacterStore";
import ensureAdminExists from "@/db/queries/admins/ensureAdminExists";
import createDungeonWorld from "@/db/queries/world-dungeons/createDungeonWorld";
import getWorldDungeon from "@/db/queries/world-dungeons/getWorldDungeon";
import listWorldDungeons from "@/db/queries/world-dungeons/listWorldDungeons";
import saveWorldDungeonProgress from "@/db/queries/world-dungeons/saveWorldDungeonProgress";
import createWorld from "@/db/queries/worlds/createWorld";
import deleteWorld from "@/db/queries/worlds/deleteWorld";
import ensureWorldExists from "@/db/queries/worlds/ensureWorldExists";
import getWorld from "@/db/queries/worlds/getWorld";
import listWorlds from "@/db/queries/worlds/listWorlds";
import setWorldBuilding from "@/db/queries/worlds/setWorldBuilding";
import setWorldDungeonPortals from "@/db/queries/worlds/setWorldDungeonPortals";
import setWorldInventoryOnDeath from "@/db/queries/worlds/setWorldInventoryOnDeath";
import setWorldMobSpawning from "@/db/queries/worlds/setWorldMobSpawning";
import setWorldPvp from "@/db/queries/worlds/setWorldPvp";
import setWorldTimeOverride from "@/db/queries/worlds/setWorldTimeOverride";

export function createDbGameServerStorage(
  db: Kysely<LorahworldServerDatabaseTables>,
): IGameServerStorage {
  const admins = new DbAdminStore(db);
  return {
    worlds: {
      ensureExists: (opts) => ensureWorldExists(db, opts),
      get: (world_id) => getWorld(db, world_id),
      list: () => listWorlds(db),
      create: (world) => createWorld(db, world),
      delete: (world_id) => deleteWorld(db, world_id),
      setTimeOverride: (opts) => setWorldTimeOverride(db, opts),
      setMobSpawning: (opts) => setWorldMobSpawning(db, opts),
      setInventoryOnDeath: (opts) => setWorldInventoryOnDeath(db, opts),
      setBuilding: (opts) => setWorldBuilding(db, opts),
      setPvp: (opts) => setWorldPvp(db, opts),
      setDungeonPortals: (opts) => setWorldDungeonPortals(db, opts),
    },
    dungeons: {
      create: (opts) => createDungeonWorld(db, opts),
      get: (world_id) => getWorldDungeon(db, world_id),
      list: () => listWorldDungeons(db),
      saveProgress: (world_id, progress) =>
        saveWorldDungeonProgress(db, { world_id, progress }),
    },
    characters: new DbCharacterStore(db),
    // Loaded on join here; written by the world persistence queue as
    // players leave (see world/world-runtime.ts)
    characterStates: new DbCharacterStateStore(db),
    admins: {
      isAdmin: (uid) => admins.isAdmin(uid),
      list: () => admins.list(),
      ensureExists: (opts) => ensureAdminExists(db, opts),
    },
  };
}

export default createDbGameServerStorage;
