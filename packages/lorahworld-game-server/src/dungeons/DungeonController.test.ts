import { describe, expect, test } from "bun:test";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { WorldManager } from "@/world/WorldManager";
import type { ICreateDungeonWorldOpts } from "@/storage/world-storage-types";
import DungeonController from "./DungeonController";
import { describeDungeonWorld, dungeonWorldName } from "./describe-dungeon-world";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const noopLogger: ILogger = { log: () => {}, warn: () => {}, error: () => {}, verbose: () => {} };

const DUNGEON_ID = "dungeon-abcdefghijkl";
const ENTRANCE = {
  dungeon_type_id: "catacombs" as const,
  return_position: [10.5, 3, 22.5] as [number, number, number],
};

function overworld(overrides: Partial<WorldDefinition> = {}): WorldDefinition {
  return {
    type: "world-definition",
    id: "lorahworld",
    name: "lorahworld",
    terrain_generator: "biome_v1",
    time_epoch_ms: 1_000,
    time_override: null,
    mob_spawning: "standard",
    mob_despawning: "distant",
    inventory_on_death: "drop_all",
    ground_friction: 8,
    air_friction: 2,
    atmosphere: "overworld",
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
    ...overrides,
  };
}

function dungeonRecord(cleared: boolean = false): WorldDungeon {
  return {
    dungeon_type_id: "catacombs",
    return_world_id: "lorahworld",
    return_position: ENTRANCE.return_position,
    slain_spawn_ids: [],
    cleared,
  };
}

function setup(opts: { loaded?: string[]; stored?: Record<string, WorldDefinition>; dungeons?: Record<string, WorldDungeon>; shuttingDown?: boolean } = {}) {
  const stored: Record<string, WorldDefinition> = { lorahworld: overworld(), ...opts.stored };
  const dungeons: Record<string, WorldDungeon> = { ...opts.dungeons };
  const loaded = new Set(opts.loaded ?? []);
  const created: ICreateDungeonWorldOpts[] = [];
  const deleted: string[] = [];
  const closing: string[] = [];
  const riftsClosed: [string, string][] = [];
  const worlds = {
    isShuttingDown: opts.shuttingDown ?? false,
    getWorld: (id: string) => (loaded.has(id) ? { isActive: true } : undefined),
    isClosingWorld: (id: string) => closing.includes(id),
    closeWorld: (id: string) => {
      closing.push(id);
      return Promise.resolve([]);
    },
    releaseWorld: (id: string) => {
      closing.splice(closing.indexOf(id), 1);
    },
    closeDungeonPortal: (world_id: string, dungeon_world_id: string) => {
      riftsClosed.push([world_id, dungeon_world_id]);
      return true;
    },
  } as unknown as WorldManager;
  const controller = new DungeonController({
    worlds,
    getWorld: (id) => Promise.resolve(stored[id] ?? null),
    createDungeonWorld: (createOpts) => {
      created.push(createOpts);
      stored[createOpts.world.id] = createOpts.world;
      dungeons[createOpts.world.id] = createOpts.dungeon;
      return Promise.resolve(createOpts.world);
    },
    getWorldDungeon: (id) => Promise.resolve(dungeons[id] ?? null),
    listWorldDungeons: () => Promise.resolve(new Map(Object.entries(dungeons))),
    deleteWorldRow: (id) => {
      deleted.push(id);
      const world = stored[id] ?? null;
      delete stored[id];
      delete dungeons[id];
      return Promise.resolve(world);
    },
    logger: noopLogger,
  });
  return { controller, created, deleted, riftsClosed, loaded, closing };
}

describe("describeDungeonWorld", () => {
  test("a dark, rift-less world of the dungeon's own generator, playing by the overworld's rules", () => {
    const { world, dungeon } = describeDungeonWorld({
      dungeon_world_id: DUNGEON_ID,
      origin: overworld(),
      from_world_id: "lorahworld",
      entrance: ENTRANCE,
      now: 5_000,
    });
    expect(world).toEqual({
      type: "world-definition",
      id: DUNGEON_ID,
      name: "The Catacombs ghijkl",
      terrain_generator: "catacombs_v1",
      time_epoch_ms: 5_000,
      time_override: null,
      mob_spawning: "standard",
      mob_despawning: "never",
      inventory_on_death: "drop_all",
      ground_friction: 8,
      air_friction: 2,
      atmosphere: "cavern",
      dungeon_portals: "disabled",
      building: "disabled",
      pvp: "enabled",
    });
    expect(dungeon).toEqual(dungeonRecord());
  });

  test("PvP follows the world the rift opened in, and defaults on without one", () => {
    const dungeonPvp = (origin: WorldDefinition | null) =>
      describeDungeonWorld({
        dungeon_world_id: DUNGEON_ID,
        origin,
        from_world_id: "lorahworld",
        entrance: ENTRANCE,
        now: 5_000,
      }).world.pvp;
    expect(dungeonPvp(overworld({ pvp: "disabled" }))).toBe("disabled");
    expect(dungeonPvp(overworld({ pvp: "enabled" }))).toBe("enabled");
    expect(dungeonPvp(null)).toBe("enabled");
  });

  test("names stay within a world name", () => {
    expect(dungeonWorldName({ display_name: "The Old Crypt" }, DUNGEON_ID)).toBe("The Old Crypt ghijkl");
    expect(dungeonWorldName({ display_name: "x".repeat(40) }, DUNGEON_ID).length).toBe(32);
  });
});

describe("DungeonController", () => {
  test("creates a dungeon world the first time its rift is stepped through", async () => {
    const { controller, created } = setup();
    const world = await controller.ensureDungeonWorld({
      dungeon_world_id: DUNGEON_ID,
      from_world_id: "lorahworld",
      entrance: ENTRANCE,
    });
    expect(world?.id).toBe(DUNGEON_ID);
    expect(created).toHaveLength(1);
    expect(created[0]!.dungeon).toEqual(dungeonRecord());
    // ...and only the first time
    await controller.ensureDungeonWorld({ dungeon_world_id: DUNGEON_ID, from_world_id: "lorahworld", entrance: ENTRANCE });
    expect(created).toHaveLength(1);
  });

  test("drops a dungeon whose rift closed — at once if empty, once it empties otherwise", async () => {
    const { controller, deleted, loaded } = setup({
      stored: { [DUNGEON_ID]: overworld({ id: DUNGEON_ID }), "dungeon-b": overworld({ id: "dungeon-b" }) },
      dungeons: { [DUNGEON_ID]: dungeonRecord(), "dungeon-b": dungeonRecord() },
      loaded: ["dungeon-b"],
    });
    controller.onDungeonPortalsClosed([DUNGEON_ID, "dungeon-b", "never-entered"]);
    await flush();
    expect(deleted).toEqual([DUNGEON_ID]);

    loaded.delete("dungeon-b");
    controller.onWorldClosed({ worldId: "dungeon-b", dungeon: dungeonRecord(), dungeonCleared: false });
    await flush();
    expect(deleted).toEqual([DUNGEON_ID, "dungeon-b"]);
  });

  test("drops a cleared dungeon once everyone has left, closing the rift that led there", async () => {
    const { controller, deleted, riftsClosed } = setup({
      stored: { [DUNGEON_ID]: overworld({ id: DUNGEON_ID }) },
      dungeons: { [DUNGEON_ID]: dungeonRecord(true) },
    });
    controller.onWorldClosed({ worldId: DUNGEON_ID, dungeon: dungeonRecord(), dungeonCleared: true });
    await flush();
    expect(deleted).toEqual([DUNGEON_ID]);
    expect(riftsClosed).toEqual([["lorahworld", DUNGEON_ID]]);
  });

  test("leaves dungeons be while the server shuts down: the next boot drops them", async () => {
    const { controller, deleted } = setup({
      stored: { [DUNGEON_ID]: overworld({ id: DUNGEON_ID }), "dungeon-b": overworld({ id: "dungeon-b" }) },
      dungeons: { [DUNGEON_ID]: dungeonRecord(), "dungeon-b": dungeonRecord(true) },
      shuttingDown: true,
    });
    controller.onDungeonPortalsClosed([DUNGEON_ID]);
    controller.onWorldClosed({ worldId: "dungeon-b", dungeon: dungeonRecord(true), dungeonCleared: true });
    await flush();
    expect(deleted).toEqual([]);
  });

  test("keeps an uncleared dungeon whose rift is still open, and ignores ordinary worlds", async () => {
    const { controller, deleted } = setup({
      stored: { [DUNGEON_ID]: overworld({ id: DUNGEON_ID }) },
      dungeons: { [DUNGEON_ID]: dungeonRecord() },
    });
    controller.onWorldClosed({ worldId: DUNGEON_ID, dungeon: dungeonRecord(), dungeonCleared: false });
    controller.onWorldClosed({ worldId: "lorahworld", dungeon: null, dungeonCleared: false });
    await flush();
    expect(deleted).toEqual([]);
  });

  test("never deletes a dungeon someone has joined again meanwhile", async () => {
    const { controller, deleted } = setup({
      stored: { [DUNGEON_ID]: overworld({ id: DUNGEON_ID }) },
      dungeons: { [DUNGEON_ID]: dungeonRecord(true) },
      loaded: [DUNGEON_ID],
    });
    controller.onWorldClosed({ worldId: DUNGEON_ID, dungeon: dungeonRecord(), dungeonCleared: true });
    await flush();
    expect(deleted).toEqual([]);
  });

  test("drops every dungeon left over from the last run at boot", async () => {
    const { controller, deleted, closing } = setup({
      dungeons: { "dungeon-a": dungeonRecord(), "dungeon-b": dungeonRecord(true) },
    });
    expect(await controller.purgeDungeonsAtBoot()).toBe(2);
    expect(deleted.sort()).toEqual(["dungeon-a", "dungeon-b"]);
    expect(closing).toEqual([]);
  });
});
