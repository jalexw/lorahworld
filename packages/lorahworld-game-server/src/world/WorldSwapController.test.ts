import { describe, expect, test } from "bun:test";
import WorldSwapController, {
  PORTAL_SWAP_RETRY_COOLDOWN_MS,
  TUTORIAL_FINISHED_SWAP_REASON,
  TUTORIAL_WORLD_CLOSED_REASON,
} from "./WorldSwapController";
import type {
  IInitiateWorldSwapOpts,
  WorldManager,
} from "./WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type {
  IDungeonController,
  IEnterDungeonOpts,
} from "@/dungeons/DungeonController";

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
    dungeon_portals: "enabled",
    building: "enabled",
    pvp: "enabled",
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
  /** A fake dungeon controller (records the dungeons it was asked for). */
  dungeons?: IDungeonController;
  /** The tutorial world's id the fake WorldManager reports (none by default). */
  tutorialWorldId?: string;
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
    tutorialWorldId: opts?.tutorialWorldId ?? null,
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
    ...(opts?.dungeons ? { dungeons: opts.dungeons } : {}),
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

describe("WorldSwapController rifts to dungeons", () => {
  function fakeDungeons(created: WorldDefinition | null): IDungeonController & {
    entered: IEnterDungeonOpts[];
  } {
    const entered: IEnterDungeonOpts[] = [];
    return {
      entered,
      ensureDungeonWorld: (opts: IEnterDungeonOpts) => {
        entered.push(opts);
        return Promise.resolve(created);
      },
      onDungeonPortalsClosed: () => {},
      onWorldClosed: () => {},
      purgeDungeonsAtBoot: () => Promise.resolve(0),
    };
  }

  const ENTRANCE = {
    dungeon_type_id: "old_crypt" as const,
    return_position: [10.5, 0, 22.5] as [number, number, number],
  };

  test("the first step through a rift creates its dungeon, then carries the player in", async () => {
    const dungeons = fakeDungeons(storedWorld("dungeon-abcdefghijkl"));
    const { controller, initiations } = setup({ dungeons });
    controller.onPortalContact({
      uid: UID,
      from_world_id: "lorahworld",
      destination_world_id: "dungeon-abcdefghijkl",
      dungeon_entrance: ENTRANCE,
    });
    await flush();
    expect(dungeons.entered).toEqual([
      { dungeon_world_id: "dungeon-abcdefghijkl", from_world_id: "lorahworld", entrance: ENTRANCE },
    ]);
    expect(initiations).toEqual([
      {
        uid: UID,
        from_world_id: "lorahworld",
        to_world_id: "dungeon-abcdefghijkl",
        reason: "You stepped through a rift into The Old Crypt.",
      },
    ]);
  });

  test("a rift whose dungeon already exists just carries the player in", async () => {
    const dungeons = fakeDungeons(null);
    const { controller, initiations } = setup({
      dungeons,
      existingWorlds: ["lorahworld", "dungeon-abcdefghijkl"],
    });
    controller.onPortalContact({
      uid: UID,
      from_world_id: "lorahworld",
      destination_world_id: "dungeon-abcdefghijkl",
      dungeon_entrance: ENTRANCE,
    });
    await flush();
    expect(dungeons.entered).toHaveLength(0);
    expect(initiations).toHaveLength(1);
  });

  test("a dungeon's way out sets the player down in front of the rift they came in by", async () => {
    const { controller, initiations } = setup();
    controller.onPortalContact({
      uid: UID,
      from_world_id: "dungeon-abcdefghijkl",
      destination_world_id: "lorahworld",
      arrival_position: [10.5, 0, 22.5],
    });
    await flush();
    expect(initiations).toEqual([
      {
        uid: UID,
        from_world_id: "dungeon-abcdefghijkl",
        to_world_id: "lorahworld",
        reason: "You stepped back out through the rift to world 'lorahworld'.",
        arrival_position: [10.5, 0, 22.5],
      },
    ]);
  });

  test("a rift to a dungeon that could not be created is dead", async () => {
    const dungeons = fakeDungeons(null);
    const { controller, initiations } = setup({ dungeons });
    controller.onPortalContact({
      uid: UID,
      from_world_id: "lorahworld",
      destination_world_id: "dungeon-abcdefghijkl",
      dungeon_entrance: ENTRANCE,
    });
    await flush();
    expect(initiations).toHaveLength(0);
  });
});

describe("WorldSwapController and the tutorial world", () => {
  const TUTORIAL = "tutorial";

  test("an admin cannot swap into it", async () => {
    const { controller, initiations } = setup({
      tutorialWorldId: TUTORIAL,
      existingWorlds: ["lorahworld", TUTORIAL],
    });
    const response = await controller.swapConnectedPlayer({
      socket_id: "s1",
      uid: UID,
      world: TUTORIAL,
      create: true,
    });
    expect(response).toEqual({ ok: false, reason: TUTORIAL_WORLD_CLOSED_REASON });
    expect(initiations).toHaveLength(0);
  });

  test("no portal may be placed to it, and a portal naming it goes dead", async () => {
    const { controller, initiations } = setup({
      tutorialWorldId: TUTORIAL,
      existingWorlds: ["lorahworld", TUTORIAL],
    });
    expect(await controller.canPlacePortal({ socket_id: "s1", destination: TUTORIAL })).toEqual({
      ok: false,
      reason: TUTORIAL_WORLD_CLOSED_REASON,
    });
    controller.onPortalContact({ uid: UID, from_world_id: "lorahworld", destination_world_id: TUTORIAL });
    await flush();
    expect(initiations).toHaveLength(0);
  });

  test("its rift out finishes it: the swap to the default world completes the tutorial", async () => {
    const { controller, initiations } = setup({ tutorialWorldId: TUTORIAL, socketWorld: TUTORIAL });
    controller.onPortalContact({ uid: UID, from_world_id: TUTORIAL, destination_world_id: "lorahworld" });
    await flush();
    expect(initiations).toEqual([
      {
        uid: UID,
        from_world_id: TUTORIAL,
        to_world_id: "lorahworld",
        reason: TUTORIAL_FINISHED_SWAP_REASON,
        completes_tutorial: true,
      },
    ]);
  });

  test("any other world's portals finish nothing", async () => {
    const { controller, initiations } = setup({ tutorialWorldId: TUTORIAL });
    controller.onPortalContact({ uid: UID, from_world_id: "lorahworld", destination_world_id: "far_realm" });
    await flush();
    expect(initiations).toHaveLength(1);
    expect(initiations[0]).not.toHaveProperty("completes_tutorial");
  });
});
