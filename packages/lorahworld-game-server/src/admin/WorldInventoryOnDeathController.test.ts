import { describe, expect, test } from "bun:test";
import WorldInventoryOnDeathController from "./WorldInventoryOnDeathController";
import type { ISetWorldInventoryOnDeathOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type {
  InventoryOnDeathSetting,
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

function worldWith(
  id: string,
  inventory_on_death: InventoryOnDeathSetting,
): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    time_epoch_ms: 1,
    time_override: null,
    mob_spawning: "standard",
    mob_despawning: "distant",
    inventory_on_death,
    ground_friction: 6,
    air_friction: 1.2,
    atmosphere: "overworld",
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
  };
}

function setup(updatedWorlds: readonly WorldDefinition[]) {
  const persisted: ISetWorldInventoryOnDeathOpts[] = [];
  const pushed: { world_id: string; inventory_on_death: InventoryOnDeathSetting }[] = [];
  const worlds = {
    setWorldInventoryOnDeath: (
      world_id: string,
      inventory_on_death: InventoryOnDeathSetting,
    ): boolean => {
      pushed.push({ world_id, inventory_on_death });
      // Pretend only 'lorahworld' currently has a worker running.
      return world_id === "lorahworld";
    },
  } as unknown as WorldManager;

  const controller = new WorldInventoryOnDeathController({
    persist: (opts: ISetWorldInventoryOnDeathOpts): Promise<readonly WorldDefinition[]> => {
      persisted.push(opts);
      return Promise.resolve(updatedWorlds);
    },
    worlds,
    logger: noopLogger,
  });

  return { controller, persisted, pushed };
}

describe("WorldInventoryOnDeathController", () => {
  test("persists the rule for a named world and pushes it into its running worker", async () => {
    const { controller, persisted, pushed } = setup([worldWith("lorahworld", "drop_all")]);
    const result = await controller.setWorldInventoryOnDeath({
      inventory_on_death: "drop_all",
      world: "lorahworld",
      admin_uid: ADMIN_UID,
    });
    expect(persisted).toEqual([{ world_id: "lorahworld", inventory_on_death: "drop_all" }]);
    expect(pushed).toEqual([{ world_id: "lorahworld", inventory_on_death: "drop_all" }]);
    expect(result.updated.map((world) => world.id)).toEqual(["lorahworld"]);
    expect(result.live).toEqual(["lorahworld"]);
  });

  test("targets every world when none is named, reporting which were live", async () => {
    const { controller, persisted, pushed } = setup([
      worldWith("lorahworld", "keep_equipment"),
      worldWith("dungeon", "keep_equipment"),
    ]);
    const result = await controller.setWorldInventoryOnDeath({
      inventory_on_death: "keep_equipment",
      admin_uid: ADMIN_UID,
    });
    expect(persisted).toEqual([{ world_id: null, inventory_on_death: "keep_equipment" }]);
    expect(pushed.map((p) => p.world_id)).toEqual(["lorahworld", "dungeon"]);
    expect(result.updated.map((world) => world.id)).toEqual(["lorahworld", "dungeon"]);
    expect(result.live).toEqual(["lorahworld"]);
  });

  test("an unknown world updates nothing and pushes nothing", async () => {
    const { controller, pushed } = setup([]);
    const result = await controller.setWorldInventoryOnDeath({
      inventory_on_death: "drop_all",
      world: "nowhere",
      admin_uid: ADMIN_UID,
    });
    expect(pushed).toEqual([]);
    expect(result.updated).toEqual([]);
    expect(result.live).toEqual([]);
  });
});
