import { describe, expect, test } from "bun:test";
import WorldCreationController from "./WorldCreationController";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { CreateWorldRequest } from "@lorahworld/common/SocketEvents";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { TCreateWorldResult } from "@/storage/world-storage-types";
import { FLAT_TEST_WORLD_GENERATOR_ID } from "@lorahworld/common/TestWorlds";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const ADMIN_UID = "11111111-1111-1111-1111-111111111111";
const NOW_MS = 1_750_000_000_000;

const REQUEST: CreateWorldRequest = {
  id: "far_realm",
  name: "Far Realm",
  terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
  atmosphere: "overworld",
  dungeon_portals: "enabled",
  building: "enabled",
  pvp: "enabled",
  mob_spawning: "peaceful",
  mob_despawning: "distant",
  inventory_on_death: "drop_all",
  ground_friction: 4,
  air_friction: 1,
};

function setup(
  opts: {
    /** Ids and names of the stored worlds (each stored world uses both). */
    stored?: readonly string[];
    closing?: readonly string[];
  } = {},
) {
  const stored = new Set<string>(opts.stored ?? []);
  const closing = new Set<string>(opts.closing ?? []);
  const inserted: WorldDefinition[] = [];
  const controller = new WorldCreationController({
    worlds: { isClosingWorld: (id: string): boolean => closing.has(id) },
    insertWorld: (world: WorldDefinition): Promise<TCreateWorldResult> => {
      if (stored.has(world.id)) {
        return Promise.resolve({ taken: "id" });
      }
      if (stored.has(world.name)) {
        return Promise.resolve({ taken: "name" });
      }
      stored.add(world.id);
      inserted.push(world);
      return Promise.resolve({ created: world });
    },
    logger: noopLogger,
    now: () => NOW_MS,
  });
  return { controller, inserted };
}

describe("WorldCreationController", () => {
  test("stores the requested world with its clock starting now", async () => {
    const { controller, inserted } = setup();
    const response = await controller.createWorld({
      request: REQUEST,
      admin_uid: ADMIN_UID,
    });

    const expected: WorldDefinition = {
      type: "world-definition",
      ...REQUEST,
      time_epoch_ms: NOW_MS,
      time_override: null,
    };
    expect(inserted).toEqual([expected]);
    expect(response).toEqual({ ok: true, world: expected });
  });

  test("accepts a test world fixture's generator under any id", async () => {
    const { controller } = setup();
    const response = await controller.createWorld({
      request: {
        ...REQUEST,
        id: "my-flat-sandbox",
        terrain_generator: FLAT_TEST_WORLD_GENERATOR_ID,
      },
      admin_uid: ADMIN_UID,
    });
    expect(response.ok).toBe(true);
  });

  test("refuses an unregistered terrain generator without inserting", async () => {
    const { controller, inserted } = setup();
    const response = await controller.createWorld({
      request: { ...REQUEST, terrain_generator: "moon_v9" },
      admin_uid: ADMIN_UID,
    });
    expect(inserted).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "Unknown terrain generator 'moon_v9'.",
    });
  });

  test("refuses an id that is taken, leaving the stored world alone", async () => {
    const { controller, inserted } = setup({ stored: [REQUEST.id] });
    const response = await controller.createWorld({
      request: REQUEST,
      admin_uid: ADMIN_UID,
    });
    expect(inserted).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "A world with id 'far_realm' already exists.",
    });
  });

  test("refuses a name that is taken (names are unique too)", async () => {
    const { controller, inserted } = setup({ stored: [REQUEST.name] });
    const response = await controller.createWorld({
      request: REQUEST,
      admin_uid: ADMIN_UID,
    });
    expect(inserted).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "A world named 'Far Realm' already exists.",
    });
  });

  test("refuses an id whose world is mid-deletion", async () => {
    const { controller, inserted } = setup({ closing: [REQUEST.id] });
    const response = await controller.createWorld({
      request: REQUEST,
      admin_uid: ADMIN_UID,
    });
    expect(inserted).toHaveLength(0);
    expect(response.ok).toBe(false);
  });

  test("refuses the tutorial world's reserved id", async () => {
    const { controller, inserted } = setup();
    const response = await controller.createWorld({
      request: { ...REQUEST, id: "tutorial" },
      admin_uid: ADMIN_UID,
    });
    expect(inserted).toHaveLength(0);
    expect(response).toEqual({
      ok: false,
      reason: "The world id 'tutorial' is reserved for the tutorial world.",
    });
  });
});
