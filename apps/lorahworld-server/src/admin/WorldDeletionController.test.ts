import { describe, expect, test } from "bun:test";
import WorldDeletionController, {
  WORLD_DELETED_KICK_REASON,
} from "./WorldDeletionController";
import type { IEnsureWorldExistsOpts } from "@/db/queries/worlds/ensureWorldExists";
import type { WorldManager } from "@/world/WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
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
  };
}

interface ISetupOpts {
  /** Worlds the fake delete query knows about, keyed by id. */
  stored?: readonly WorldDefinition[];
  /** Players closeWorld reports as kicked. */
  kicked?: number;
  /** Makes the fake delete query reject, to test cleanup on failure. */
  deleteFailure?: Error;
}

function setup(opts: ISetupOpts = {}) {
  const stored = new Map<string, WorldDefinition>(
    (opts.stored ?? [storedWorld(DEFAULT_WORLD_ID)]).map((world) => [
      world.id,
      world,
    ]),
  );
  // Ordered trace of everything the controller did, so tests can assert the
  // kick happens before the delete and the release always happens last.
  const calls: string[] = [];
  const recreated: IEnsureWorldExistsOpts[] = [];

  const worlds = {
    closeWorld: (worldId: string, reason: string): Promise<number> => {
      calls.push(`close:${worldId}:${reason}`);
      return Promise.resolve(opts.kicked ?? 0);
    },
    releaseWorld: (worldId: string): void => {
      calls.push(`release:${worldId}`);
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
    },
    logger: noopLogger,
  });

  return { controller, calls, recreated, stored };
}

describe("WorldDeletionController", () => {
  test("kicks the world's players before deleting its rows", async () => {
    const { controller, calls } = setup({
      stored: [storedWorld("old_world")],
      kicked: 2,
    });
    const result = await controller.deleteWorld({
      world: "old_world",
      admin_uid: ADMIN_UID,
    });

    expect(result).not.toBeNull();
    expect(result!.deleted.id).toBe("old_world");
    expect(result!.kicked_players).toBe(2);
    expect(calls).toEqual([
      `close:old_world:${WORLD_DELETED_KICK_REASON}`,
      "delete:old_world",
      "release:old_world",
    ]);
  });

  test("does not regenerate a world that is not the default world", async () => {
    const { controller, recreated } = setup({
      stored: [storedWorld("old_world")],
    });
    const result = await controller.deleteWorld({
      world: "old_world",
      admin_uid: ADMIN_UID,
    });

    expect(result!.regenerated).toBeNull();
    expect(recreated).toHaveLength(0);
  });

  test("regenerates the default world with the configured default terrain generator", async () => {
    // The stored default world was created with the legacy generator; the
    // regenerated one must use the *currently configured* default instead —
    // this is the production hills_v1 → biome_v1 swap.
    const { controller, calls, recreated } = setup({
      stored: [storedWorld(DEFAULT_WORLD_ID, "hills_v1")],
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
      },
    ]);
    // The world id only reopens for joins after the fresh row exists.
    expect(calls).toEqual([
      `close:${DEFAULT_WORLD_ID}:${WORLD_DELETED_KICK_REASON}`,
      `delete:${DEFAULT_WORLD_ID}`,
      `recreate:${DEFAULT_WORLD_ID}`,
      `release:${DEFAULT_WORLD_ID}`,
    ]);
  });

  test("resolves null for an unknown world, still releasing the world id", async () => {
    const { controller, calls } = setup({ stored: [] });
    const result = await controller.deleteWorld({
      world: "no_such_world",
      admin_uid: ADMIN_UID,
    });

    expect(result).toBeNull();
    expect(calls).toContain("release:no_such_world");
  });

  test("releases the world id even when the deletion fails", async () => {
    const { controller, calls } = setup({
      deleteFailure: new Error("db unavailable"),
    });
    await expect(
      controller.deleteWorld({
        world: DEFAULT_WORLD_ID,
        admin_uid: ADMIN_UID,
      }),
    ).rejects.toThrow("db unavailable");
    expect(calls).toContain(`release:${DEFAULT_WORLD_ID}`);
  });
});
