import tutorialWorldRowOpts from "@/tutorial/tutorial-world-row";
import { describe, expect, test } from "bun:test";
import WorldDeletionController, {
  WORLD_DELETED_KICK_REASON,
  WORLD_DELETION_FAILED_KICK_REASON,
} from "./WorldDeletionController";
import type { IEnsureWorldExistsOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { AnnounceWorldDeletedEvent } from "@lorahworld/common/SocketEvents";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const ADMIN_UID = "11111111-1111-1111-1111-111111111111";
const DEFAULT_WORLD_ID = "lorahworld";

function storedWorld(
  id: string,
  terrain_generator: string = "hills_v1",
): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator,
    time_epoch_ms: 1_700_000_000_000,
    time_override: null,
    mob_spawning: "standard",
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

interface ISetupOpts {
  /** Worlds the fake delete query knows about, keyed by id. */
  stored?: readonly WorldDefinition[];
  /** Socket ids closeWorld reports as kicked. */
  kickedSockets?: readonly string[];
  /** Makes the fake delete query reject, to test cleanup on failure. */
  deleteFailure?: Error;
  /** The tutorial world's row, when the tutorial is enabled. */
  tutorialWorld?: IEnsureWorldExistsOpts;
}

function setup(opts: ISetupOpts = {}) {
  const stored = new Map<string, WorldDefinition>(
    (opts.stored ?? [storedWorld(DEFAULT_WORLD_ID)]).map((world) => [
      world.id,
      world,
    ]),
  );
  // Ordered trace of everything the controller did, so tests can assert the
  // kick happens before the delete and the notification always comes last,
  // after the world id has been released for joins again.
  const calls: string[] = [];
  const recreated: IEnsureWorldExistsOpts[] = [];
  const notifications: {
    socket_ids: readonly string[];
    event: AnnounceWorldDeletedEvent;
  }[] = [];

  const worlds = {
    closeWorld: (worldId: string): Promise<readonly string[]> => {
      calls.push(`close:${worldId}`);
      return Promise.resolve(opts.kickedSockets ?? []);
    },
    releaseWorld: (worldId: string): void => {
      calls.push(`release:${worldId}`);
    },
    notifyWorldDeleted: (
      socket_ids: readonly string[],
      event: AnnounceWorldDeletedEvent,
    ): void => {
      calls.push(`notify:${event.world}:${event.destination.kind}`);
      notifications.push({ socket_ids, event });
    },
  } as unknown as WorldManager;

  const controller = new WorldDeletionController({
    worlds,
    deleteWorldRow: (world_id: string): Promise<WorldDefinition | null> => {
      calls.push(`delete:${world_id}`);
      if (opts.deleteFailure) {
        return Promise.reject(opts.deleteFailure);
      }
      const deleted = stored.get(world_id) ?? null;
      stored.delete(world_id);
      return Promise.resolve(deleted);
    },
    recreateWorld: (
      recreateOpts: IEnsureWorldExistsOpts,
    ): Promise<WorldDefinition> => {
      calls.push(`recreate:${recreateOpts.id}`);
      recreated.push(recreateOpts);
      const fresh = storedWorld(recreateOpts.id, recreateOpts.terrain_generator);
      stored.set(fresh.id, fresh);
      return Promise.resolve(fresh);
    },
    config: {
      default_world_id: DEFAULT_WORLD_ID,
      default_terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
      default_mob_spawning: "standard",
      default_mob_despawning: "distant",
      default_ground_friction: 6,
      default_air_friction: 1.2,
      default_atmosphere: "overworld",
      default_dungeon_portals: "enabled",
      default_building: "enabled",
      default_pvp: "enabled",
      default_inventory_on_death: "keep_all",
    },
    ...(opts.tutorialWorld ? { tutorial_world: opts.tutorialWorld } : {}),
    logger: noopLogger,
  });

  return { controller, calls, recreated, notifications, stored };
}

describe("WorldDeletionController", () => {
  test("kicks the world's players before deleting its rows", async () => {
    const { controller, calls } = setup({
      stored: [storedWorld("old_world")],
      kickedSockets: ["s1", "s2"],
    });
    const result = await controller.deleteWorld({
      world: "old_world",
      admin_uid: ADMIN_UID,
    });

    expect(result).not.toBeNull();
    expect(result!.deleted.id).toBe("old_world");
    expect(result!.kicked_players).toBe(2);
    expect(calls).toEqual([
      "close:old_world",
      "delete:old_world",
      "release:old_world",
      "notify:old_world:lobby",
    ]);
  });

  test("sends players of a non-default world to the lobby", async () => {
    const { controller, recreated, notifications } = setup({
      stored: [storedWorld("old_world")],
      kickedSockets: ["s1"],
    });
    const result = await controller.deleteWorld({
      world: "old_world",
      admin_uid: ADMIN_UID,
    });

    expect(result!.regenerated).toBeNull();
    expect(recreated).toHaveLength(0);
    expect(notifications).toEqual([
      {
        socket_ids: ["s1"],
        event: {
          type: "worldDeleted",
          world: "old_world",
          reason: WORLD_DELETED_KICK_REASON,
          destination: { kind: "lobby" },
        },
      },
    ]);
  });

  test("regenerates the default world and sends its players into the fresh world", async () => {
    // The stored default world was created with the legacy generator; the
    // regenerated one must use the *currently configured* default instead —
    // this is the production hills_v1 → biome_v1 swap — and the kicked
    // players are sent straight into it rather than dropped at the lobby.
    const { controller, calls, recreated, notifications } = setup({
      stored: [storedWorld(DEFAULT_WORLD_ID, "hills_v1")],
      kickedSockets: ["s1", "s2"],
    });
    const result = await controller.deleteWorld({
      world: DEFAULT_WORLD_ID,
      admin_uid: ADMIN_UID,
    });

    expect(result!.deleted.terrain_generator).toBe("hills_v1");
    expect(result!.regenerated).not.toBeNull();
    expect(result!.regenerated!.terrain_generator).toBe(
      DEFAULT_TERRAIN_GENERATOR_ID,
    );
    expect(recreated).toEqual([
      {
        id: DEFAULT_WORLD_ID,
        name: DEFAULT_WORLD_ID,
        terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
        mob_spawning: "standard",
        mob_despawning: "distant",
        movement_friction: { ground_friction: 6, air_friction: 1.2 },
        atmosphere: "overworld",
        dungeon_portals: "enabled",
        building: "enabled",
        pvp: "enabled",
        inventory_on_death: "keep_all",
      },
    ]);
    expect(notifications).toEqual([
      {
        socket_ids: ["s1", "s2"],
        event: {
          type: "worldDeleted",
          world: DEFAULT_WORLD_ID,
          reason: WORLD_DELETED_KICK_REASON,
          destination: { kind: "world", world: DEFAULT_WORLD_ID },
        },
      },
    ]);
    // The notification is last, after the fresh row exists and the world id
    // is released — so a client that rejoins on receipt is never refused.
    expect(calls).toEqual([
      `close:${DEFAULT_WORLD_ID}`,
      `delete:${DEFAULT_WORLD_ID}`,
      `recreate:${DEFAULT_WORLD_ID}`,
      `release:${DEFAULT_WORLD_ID}`,
      `notify:${DEFAULT_WORLD_ID}:world`,
    ]);
  });

  test("resolves null for an unknown world, still releasing the world id", async () => {
    const { controller, calls, notifications } = setup({ stored: [] });
    const result = await controller.deleteWorld({
      world: "no_such_world",
      admin_uid: ADMIN_UID,
    });

    expect(result).toBeNull();
    expect(calls).toContain("release:no_such_world");
    // Nobody was in a world that does not exist, so nobody is notified.
    expect(notifications).toHaveLength(0);
  });

  test("on failure, releases the world id and sends the kicked players to the lobby", async () => {
    const { controller, calls, notifications } = setup({
      kickedSockets: ["s1"],
      deleteFailure: new Error("db unavailable"),
    });
    await expect(
      controller.deleteWorld({
        world: DEFAULT_WORLD_ID,
        admin_uid: ADMIN_UID,
      }),
    ).rejects.toThrow("db unavailable");

    // Players were already kicked when the failure hit: they are sent to the
    // lobby (with release first, so they can rejoin the surviving world).
    expect(calls).toEqual([
      `close:${DEFAULT_WORLD_ID}`,
      `delete:${DEFAULT_WORLD_ID}`,
      `release:${DEFAULT_WORLD_ID}`,
      `notify:${DEFAULT_WORLD_ID}:lobby`,
    ]);
    expect(notifications).toEqual([
      {
        socket_ids: ["s1"],
        event: {
          type: "worldDeleted",
          world: DEFAULT_WORLD_ID,
          reason: WORLD_DELETION_FAILED_KICK_REASON,
          destination: { kind: "lobby" },
        },
      },
    ]);
  });

  test("regenerates the tutorial world (while it is enabled), sending its trainees back in", async () => {
    const tutorialWorld = tutorialWorldRowOpts();
    const { controller, recreated, notifications } = setup({
      stored: [storedWorld(DEFAULT_WORLD_ID), storedWorld("tutorial", "tutorial_v1")],
      kickedSockets: ["s1"],
      tutorialWorld,
    });
    const result = await controller.deleteWorld({ world: "tutorial", admin_uid: ADMIN_UID });
    expect(result!.regenerated?.id).toBe("tutorial");
    expect(recreated).toEqual([tutorialWorld]);
    expect(notifications[0]!.event.destination).toEqual({ kind: "world", world: "tutorial" });
  });

  test("deletes the tutorial world for good while the tutorial is disabled", async () => {
    const { controller, recreated } = setup({
      stored: [storedWorld(DEFAULT_WORLD_ID), storedWorld("tutorial", "tutorial_v1")],
    });
    const result = await controller.deleteWorld({ world: "tutorial", admin_uid: ADMIN_UID });
    expect(result!.regenerated).toBeNull();
    expect(recreated).toEqual([]);
  });
});
