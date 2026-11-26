// in-memory-world-store.ts
//
// The stored worlds and the dungeon records of some of them, in memory —
// under the same rules as the dedicated server's `worlds` and
// `world_dungeons` tables: ids and names are unique, the stored world wins
// over an ensure's defaults, deleting a world deletes its dungeon record and
// clears the spot of every character who last stood in it.

import type { WorldDungeon, WorldDungeonProgress } from "@lorahworld/common/Dungeons";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import { normalizeDaylightCyclePhase } from "@lorahworld/common/WorldTime";
import type { IWorldDungeonStore, IWorldStore } from "../IGameServerStorage";
import type {
  ICreateDungeonWorldOpts,
  IEnsureWorldExistsOpts,
  TCreateWorldResult,
} from "../world-storage-types";
import type { IInMemoryStorageState } from "./in-memory-state";

/** Apply a change to one world, or to every world `includes` lets through. */
function updateWorlds(
  memory: IInMemoryStorageState,
  world_id: WorldId | null | undefined,
  change: (world: WorldDefinition) => WorldDefinition,
  includes: (world: WorldDefinition) => boolean = (): boolean => true,
): readonly WorldDefinition[] {
  const targets: WorldDefinition[] = world_id
    ? [memory.worldsById.get(world_id)].filter(
        (world): world is WorldDefinition => world !== undefined,
      )
    : [...memory.worldsById.values()].filter(includes);
  return targets.map((world): WorldDefinition => {
    const updated: WorldDefinition = change(world);
    memory.worldsById.set(updated.id, updated);
    return structuredClone(updated);
  });
}

function insertWorld(memory: IInMemoryStorageState, world: WorldDefinition): TCreateWorldResult {
  if (memory.worldsById.has(world.id)) {
    return { taken: "id" };
  }
  for (const existing of memory.worldsById.values()) {
    if (existing.name === world.name) {
      return { taken: "name" };
    }
  }
  memory.worldsById.set(world.id, structuredClone(world));
  return { created: structuredClone(world) };
}

export function createInMemoryWorldStore(memory: IInMemoryStorageState): IWorldStore {
  const isNotDungeon = (world: WorldDefinition): boolean =>
    !memory.dungeonsByWorldId.has(world.id);
  return {
    ensureExists: async (opts: IEnsureWorldExistsOpts): Promise<WorldDefinition> => {
      const existing: WorldDefinition | undefined = memory.worldsById.get(opts.id);
      if (existing) {
        return structuredClone(existing);
      }
      const world: WorldDefinition = {
        type: "world-definition",
        id: opts.id,
        name: opts.name,
        terrain_generator: opts.terrain_generator,
        time_epoch_ms: memory.now(),
        time_override: null,
        mob_spawning: opts.mob_spawning,
        mob_despawning: opts.mob_despawning,
        inventory_on_death: opts.inventory_on_death,
        ground_friction: opts.movement_friction.ground_friction,
        air_friction: opts.movement_friction.air_friction,
        atmosphere: opts.atmosphere,
        dungeon_portals: opts.dungeon_portals,
        building: opts.building,
        pvp: opts.pvp,
      };
      memory.worldsById.set(world.id, world);
      return structuredClone(world);
    },
    get: async (world_id: WorldId): Promise<WorldDefinition | null> => {
      const world: WorldDefinition | undefined = memory.worldsById.get(world_id);
      return world ? structuredClone(world) : null;
    },
    list: async (): Promise<readonly WorldDefinition[]> =>
      [...memory.worldsById.values()].map((world) => structuredClone(world)),
    create: async (world: WorldDefinition): Promise<TCreateWorldResult> =>
      insertWorld(memory, world),
    delete: async (world_id: WorldId): Promise<WorldDefinition | null> => {
      const world: WorldDefinition | undefined = memory.worldsById.get(world_id);
      if (!world) {
        return null;
      }
      memory.worldsById.delete(world_id);
      memory.dungeonsByWorldId.delete(world_id);
      for (const [character_id, state] of memory.characterStatesById) {
        if (state.location?.world_id === world_id) {
          memory.characterStatesById.set(character_id, { ...state, location: null });
        }
      }
      return world;
    },
    setTimeOverride: async (opts) =>
      updateWorlds(memory, opts.world_id, (world) => ({
        ...world,
        time_override: {
          phase: normalizeDaylightCyclePhase(opts.daylight_cycle),
          applied_at_ms: opts.applied_at_ms,
          applied_by_uid: opts.applied_by_uid,
        },
      })),
    setMobSpawning: async (opts) =>
      updateWorlds(memory, opts.world_id, (world) => ({
        ...world,
        mob_spawning: opts.mob_spawning,
      })),
    setInventoryOnDeath: async (opts) =>
      updateWorlds(memory, opts.world_id, (world) => ({
        ...world,
        inventory_on_death: opts.inventory_on_death,
      })),
    setBuilding: async (opts) =>
      updateWorlds(memory, 
        opts.world_id,
        (world) => ({ ...world, building: opts.building }),
        isNotDungeon,
      ),
    setPvp: async (opts) =>
      updateWorlds(memory, opts.world_id, (world) => ({
        ...world,
        pvp: opts.pvp,
      })),
    setDungeonPortals: async (opts) =>
      updateWorlds(memory, 
        opts.world_id,
        (world) => ({ ...world, dungeon_portals: opts.dungeon_portals }),
        isNotDungeon,
      ),
  };
}

export function createInMemoryWorldDungeonStore(
  memory: IInMemoryStorageState,
): IWorldDungeonStore {
  return {
    create: async ({ world, dungeon }: ICreateDungeonWorldOpts): Promise<WorldDefinition | null> => {
      // World names are unique: a dungeon whose name is somehow taken is
      // stored under its id instead
      let result: TCreateWorldResult = insertWorld(memory, world);
      if ("taken" in result && result.taken === "name") {
        result = insertWorld(memory, { ...world, name: world.id });
      }
      if ("taken" in result) {
        return null;
      }
      memory.dungeonsByWorldId.set(world.id, structuredClone(dungeon));
      return result.created;
    },
    get: async (world_id: WorldId): Promise<WorldDungeon | null> => {
      const dungeon: WorldDungeon | undefined = memory.dungeonsByWorldId.get(world_id);
      return dungeon ? structuredClone(dungeon) : null;
    },
    list: async (): Promise<ReadonlyMap<WorldId, WorldDungeon>> =>
      new Map(structuredClone([...memory.dungeonsByWorldId])),
    saveProgress: async (world_id: WorldId, progress: WorldDungeonProgress): Promise<void> => {
      const dungeon: WorldDungeon | undefined = memory.dungeonsByWorldId.get(world_id);
      if (!dungeon) {
        return;
      }
      memory.dungeonsByWorldId.set(world_id, {
        ...dungeon,
        slain_spawn_ids: [...progress.slain_spawn_ids],
        cleared: progress.cleared,
      });
    },
  };
}
