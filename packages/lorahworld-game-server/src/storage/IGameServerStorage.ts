// IGameServerStorage.ts
//
// Everything the game server keeps outside its running worlds, behind one
// interface: the worlds and their settings, which of them are dungeons, the
// characters and what they carry between visits, and who is an admin. The
// dedicated server implements it over Postgres
// (apps/lorahworld-server/src/db/DbGameServerStorage.ts); a game played
// offline keeps it in memory (InMemoryGameServerStorage.ts), gone with the
// page.
//
// A world's terrain and blocks are not here: they are loaded once as a world
// boots and written as it runs, which is the world runtime's business
// (world/world-runtime.ts).

import type { WorldDungeon, WorldDungeonProgress } from "@lorahworld/common/Dungeons";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import type { IAdminStore } from "@/admin/IAdminStore";
import type { ICharacterStateStore } from "@/characters/ICharacterStateStore";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type {
  ICreateDungeonWorldOpts,
  IEnsureAdminExistsOpts,
  IEnsureWorldExistsOpts,
  ISetWorldBuildingOpts,
  ISetWorldDungeonPortalsOpts,
  ISetWorldInventoryOnDeathOpts,
  ISetWorldMobSpawningOpts,
  ISetWorldPvpOpts,
  ISetWorldTimeOverrideOpts,
  TCreateWorldResult,
} from "./world-storage-types";

/**
 * The stored worlds. The setters return the worlds they changed: an empty
 * result means the named world does not exist.
 */
export interface IWorldStore {
  /** Store the world if its id is new, then return it as stored (the stored world wins). */
  ensureExists(opts: IEnsureWorldExistsOpts): Promise<WorldDefinition>;
  get(world_id: WorldId): Promise<WorldDefinition | null>;
  list(): Promise<readonly WorldDefinition[]>;
  /** Store a brand new world; an id or name already taken is reported, not overwritten. */
  create(world: WorldDefinition): Promise<TCreateWorldResult>;
  /**
   * Delete the world and everything stored for it, returning what it was
   * (null when there was none). Characters who last stood in it forget
   * that spot.
   */
  delete(world_id: WorldId): Promise<WorldDefinition | null>;
  setTimeOverride(opts: ISetWorldTimeOverrideOpts): Promise<readonly WorldDefinition[]>;
  setMobSpawning(opts: ISetWorldMobSpawningOpts): Promise<readonly WorldDefinition[]>;
  setInventoryOnDeath(opts: ISetWorldInventoryOnDeathOpts): Promise<readonly WorldDefinition[]>;
  /** With no world named: every world's but the dungeons'. */
  setBuilding(opts: ISetWorldBuildingOpts): Promise<readonly WorldDefinition[]>;
  setPvp(opts: ISetWorldPvpOpts): Promise<readonly WorldDefinition[]>;
  /** With no world named: every world's but the dungeons'. */
  setDungeonPortals(opts: ISetWorldDungeonPortalsOpts): Promise<readonly WorldDefinition[]>;
}

/** What makes some of the stored worlds dungeons. */
export interface IWorldDungeonStore {
  /** Store a new dungeon world and its record; null when its id was already taken. */
  create(opts: ICreateDungeonWorldOpts): Promise<WorldDefinition | null>;
  get(world_id: WorldId): Promise<WorldDungeon | null>;
  /** Every dungeon world's record, by world id. */
  list(): Promise<ReadonlyMap<WorldId, WorldDungeon>>;
  /** Record how far a dungeon has been cleared (nothing happens for a dungeon since deleted). */
  saveProgress(world_id: WorldId, progress: WorldDungeonProgress): Promise<void>;
}

/** The admins, plus the one write the server itself makes: seeding them at boot. */
export interface IGameServerAdminStore extends IAdminStore {
  /** Make the uid an admin if they are not one already. */
  ensureExists(opts: IEnsureAdminExistsOpts): Promise<void>;
}

export interface IGameServerStorage {
  worlds: IWorldStore;
  dungeons: IWorldDungeonStore;
  characters: ICharacterStore;
  characterStates: ICharacterStateStore;
  admins: IGameServerAdminStore;
}
