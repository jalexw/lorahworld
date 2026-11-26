import { describe, expect, test } from "bun:test";
import WorldMobSpawningController from "./WorldMobSpawningController";
import type { ISetWorldMobSpawningOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  MobSpawningSetting,
  WorldDefinition,
} from "@lorahworld/common/WorldDefinition";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const ADMIN_UID = "11111111-1111-1111-1111-111111111111";

function worldWith(id: string, mob_spawning: MobSpawningSetting): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    time_epoch_ms: 1,
    time_override: null,
    mob_spawning,
    mob_despawning: "distant",
    ground_friction: 6,
    air_friction: 1.2,
    atmosphere: "overworld",
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
    inventory_on_death: "keep_all",
  };
}

function setup(updatedWorlds: readonly WorldDefinition[]) {
  const persisted: ISetWorldMobSpawningOpts[] = [];
  const pushed: { world_id: string; mob_spawning: MobSpawningSetting }[] = [];
  const worlds = {
    setWorldMobSpawning: (
      world_id: string,
      mob_spawning: MobSpawningSetting,
    ): boolean => {
      pushed.push({ world_id, mob_spawning });
      // Pretend only 'lorahworld' currently has a worker running.
      return world_id === "lorahworld";
    },
  } as unknown as WorldManager;

  const controller = new WorldMobSpawningController({
    persist: (opts: ISetWorldMobSpawningOpts): Promise<readonly WorldDefinition[]> => {
      persisted.push(opts);
      return Promise.resolve(updatedWorlds);
    },
    worlds,
    logger: noopLogger,
  });

  return { controller, persisted, pushed };
}

describe("WorldMobSpawningController", () => {
  test("persists the setting for a named world and pushes it into its running worker", async () => {
    const { controller, persisted, pushed } = setup([worldWith("lorahworld", "peaceful")]);
    const result = await controller.setWorldMobSpawning({
      mob_spawning: "peaceful",
      world: "lorahworld",
      admin_uid: ADMIN_UID,
    });
    expect(persisted).toEqual([{ world_id: "lorahworld", mob_spawning: "peaceful" }]);
    expect(pushed).toEqual([{ world_id: "lorahworld", mob_spawning: "peaceful" }]);
    expect(result.updated.map((world) => world.id)).toEqual(["lorahworld"]);
    expect(result.live).toEqual(["lorahworld"]);
  });

  test("targets every world when none is named, reporting which were live", async () => {
    const { controller, persisted, pushed } = setup([
      worldWith("lorahworld", "standard"),
      worldWith("dungeon", "standard"),
    ]);
    const result = await controller.setWorldMobSpawning({
      mob_spawning: "standard",
      admin_uid: ADMIN_UID,
    });
    expect(persisted).toEqual([{ world_id: null, mob_spawning: "standard" }]);
    expect(pushed.map((push) => push.world_id)).toEqual(["lorahworld", "dungeon"]);
    expect(result.updated.map((world) => world.id)).toEqual(["lorahworld", "dungeon"]);
    expect(result.live).toEqual(["lorahworld"]);
  });

  test("an unknown world updates nothing and pushes nothing", async () => {
    const { controller, pushed } = setup([]);
    const result = await controller.setWorldMobSpawning({
      mob_spawning: "peaceful",
      world: "nowhere",
      admin_uid: ADMIN_UID,
    });
    expect(result).toEqual({ updated: [], live: [] });
    expect(pushed).toHaveLength(0);
  });
});
