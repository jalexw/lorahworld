import { describe, expect, test } from "bun:test";
import WorldSwapController, {
  PORTAL_SWAP_RETRY_COOLDOWN_MS,
} from "./WorldSwapController";
import type {
  IInitiateWorldSwapOpts,
  WorldManager,
} from "./WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";

const flush = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const UID = "22222222-2222-2222-2222-222222222222";

function storedWorld(id: string): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator: "biome_v1",
    time_epoch_ms: 1_000,
    time_override: null,
    mob_spawning: "standard",
    mob_despawning: "distant",
    ground_friction: 6,
    air_friction: 1.2,
    atmosphere: "overworld",
    inventory_on_death: "keep_all",
  };
}

function setup(opts?: {
  /** World the fake WorldManager reports the socket as playing in. */
  socketWorld?: string | null;
  /** Worlds the fake getWorld resolves (everything else is unknown). */
  existingWorlds?: readonly string[];
  /** What the fake initiateWorldSwap returns. */
  initiateResult?: boolean;
}) {
  const initiations: IInitiateWorldSwapOpts[] = [];
  const worldLookups: string[] = [];
  const existing = new Set(opts?.existingWorlds ?? ["lorahworld", "far_realm"]);
  const worlds = {
    getSocketWorldId: (): string | null =>
      opts?.socketWorld === undefined ? "lorahworld" : opts.socketWorld,
    initiateWorldSwap: (swap: IInitiateWorldSwapOpts): boolean => {
      initiations.push(swap);
      return opts?.initiateResult ?? true;
    },
  } as unknown as WorldManager;
  const controller = new WorldSwapController({
    worlds,
    getWorld: (world_id): Promise<WorldDefinition | null> => {
      worldLookups.push(world_id);
      return Promise.resolve(
        existing.has(world_id) ? storedWorld(world_id) : null,
      );
    },
    logger: noopLogger,
  });
  return { controller, initiations, worldLookups };
}

describe("WorldSwapController swapConnectedPlayer", () => {
  test("initiates a swap into an existing world", async () => {
    const { controller, initiations } = setup();
    const response = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "far_realm",
      create: false,
    });

    expect(response).toEqual({ ok: true, world: "far_realm", created: false });
    expect(initiations).toHaveLength(1);
    expect(initiations[0]).toMatchObject({
      uid: UID,
      from_world_id: "lorahworld",
      to_world_id: "far_realm",
    });
  });

  test("refuses an unknown world without create, and reports created with it", async () => {
    const { controller, initiations } = setup();
    const refused = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "brand_new",
      create: false,
    });
    expect(refused.ok).toBe(false);
    if (!refused.ok) {
      expect(refused.reason).toContain("Unknown world 'brand_new'");
    }
    expect(initiations).toHaveLength(0);

    const created = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "brand_new",
      create: true,
    });
    expect(created).toEqual({ ok: true, world: "brand_new", created: true });
    expect(initiations).toHaveLength(1);
  });

  test("refuses a player that has not joined a world", async () => {
    const { controller, initiations } = setup({ socketWorld: null });
    const response = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "far_realm",
      create: false,
    });
    expect(response.ok).toBe(false);
    expect(initiations).toHaveLength(0);
  });

  test("refuses a swap into the world the player is already in", async () => {
    const { controller, initiations } = setup();
    const response = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "lorahworld",
      create: false,
    });
    expect(response.ok).toBe(false);
    if (!response.ok) {
      expect(response.reason).toContain("already in world");
    }
    expect(initiations).toHaveLength(0);
  });

  test("reports a swap the manager could not start", async () => {
    const { controller } = setup({ initiateResult: false });
    const response = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: "far_realm",
      create: false,
    });
    expect(response.ok).toBe(false);
  });
});

describe("WorldSwapController canPlacePortal", () => {
  test("allows a portal to an existing world elsewhere", async () => {
    const { controller } = setup();
    expect(
      await controller.canPlacePortal({
        socket_id: "s1",
        destination: "far_realm",
      }),
    ).toEqual({ ok: true });
  });

  test("refuses a portal to the world it is placed in", async () => {
    const { controller } = setup();
    const verdict = await controller.canPlacePortal({
      socket_id: "s1",
      destination: "lorahworld",
    });
    expect(verdict.ok).toBe(false);
  });

  test("refuses a portal to a world that does not exist", async () => {
    const { controller } = setup();
    const verdict = await controller.canPlacePortal({
      socket_id: "s1",
      destination: "nowhere",
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toContain("Unknown world 'nowhere'");
    }
  });

  test("refuses a portal placed from the lobby", async () => {
    const { controller } = setup({ socketWorld: null });
    const verdict = await controller.canPlacePortal({
      socket_id: "s1",
      destination: "far_realm",
    });
    expect(verdict.ok).toBe(false);
  });
});

describe("WorldSwapController onPortalContact", () => {
  const contact = {
    uid: UID,
    from_world_id: "lorahworld",
    destination_world_id: "far_realm",
  };

  test("initiates a swap to the portal's destination", async () => {
    const { controller, initiations } = setup();
    controller.onPortalContact(contact);
    await flush();

    expect(initiations).toHaveLength(1);
    expect(initiations[0]).toMatchObject({
      uid: UID,
      from_world_id: "lorahworld",
      to_world_id: "far_realm",
    });
  });

  test("ignores a portal whose destination world no longer exists", async () => {
    const { controller, initiations } = setup({
      existingWorlds: ["lorahworld"],
    });
    controller.onPortalContact(contact);
    await flush();
    expect(initiations).toHaveLength(0);
  });

  test("cools down between contacts from the same player", async () => {
    const { controller, initiations, worldLookups } = setup();
    controller.onPortalContact(contact);
    controller.onPortalContact(contact);
    controller.onPortalContact(contact);
    await flush();

    // Re-reports while the player stands in the portal neither re-initiate
    // nor stack database lookups.
    expect(initiations).toHaveLength(1);
    expect(worldLookups).toHaveLength(1);
    expect(PORTAL_SWAP_RETRY_COOLDOWN_MS).toBeGreaterThan(0);
  });
});
