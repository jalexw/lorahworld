import { describe, expect, test } from "bun:test";
import WorldTimeController from "./WorldTimeController";
import type { ISetWorldTimeOverrideOpts } from "@/storage/world-storage-types";
import type { WorldManager } from "@/world/WorldManager";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { DEFAULT_TERRAIN_GENERATOR_ID } from "@lorahworld/common/ChunkTerrainGenerator";
import { IN_GAME_DAY_TICKS } from "@lorahworld/common/LorahworldServerConfig";
import {
  MIDNIGHT_PHASE,
  NOON_PHASE,
  getWorldDayLengthMs,
  getWorldTimeOfDayPhase,
} from "@lorahworld/common/WorldTime";

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const DAY_LENGTH_CONFIG = {
  tickrate: 40,
  ticks_per_game_day: IN_GAME_DAY_TICKS,
} as const;
const DAY_LENGTH_MS: number = getWorldDayLengthMs(DAY_LENGTH_CONFIG);

const ADMIN_UID = "11111111-1111-1111-1111-111111111111";

function worldWithOverride(
  id: string,
  phase: number,
  applied_at_ms: number,
): WorldDefinition {
  return {
    type: "world-definition",
    id,
    name: id,
    terrain_generator: DEFAULT_TERRAIN_GENERATOR_ID,
    // Deliberately ancient: once the time has been set, the original epoch no
    // longer decides what the clock reads.
    time_epoch_ms: 1,
    time_override: { phase, applied_at_ms, applied_by_uid: ADMIN_UID },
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

function setup(updatedWorlds: readonly WorldDefinition[]) {
  const persisted: ISetWorldTimeOverrideOpts[] = [];
  const rebased: { world_id: string; epoch: number }[] = [];
  const worlds = {
    setWorldTimeEpoch: (world_id: string, epoch: number): boolean => {
      rebased.push({ world_id, epoch });
      // Pretend only 'lorahworld' currently has a worker running.
      return world_id === "lorahworld";
    },
  } as unknown as WorldManager;

  const controller = new WorldTimeController({
    persist: (
      opts: ISetWorldTimeOverrideOpts,
    ): Promise<readonly WorldDefinition[]> => {
      persisted.push(opts);
      return Promise.resolve(updatedWorlds);
    },
    worlds,
    config: DAY_LENGTH_CONFIG,
    logger: noopLogger,
  });

  return { controller, persisted, rebased };
}

describe("WorldTimeController", () => {
  test("persists the override with the admin's uid and the time it was applied", async () => {
    const { controller, persisted } = setup([
      worldWithOverride("lorahworld", NOON_PHASE, Date.now()),
    ]);
    const before: number = Date.now();
    await controller.setWorldTime({
      daylight_cycle: NOON_PHASE,
      world: "lorahworld",
      admin_uid: ADMIN_UID,
    });

    expect(persisted).toHaveLength(1);
    expect(persisted[0]!.world_id).toBe("lorahworld");
    expect(persisted[0]!.daylight_cycle).toBe(NOON_PHASE);
    expect(persisted[0]!.applied_by_uid).toBe(ADMIN_UID);
    expect(persisted[0]!.applied_at_ms).toBeGreaterThanOrEqual(before);
  });

  test("targets every world when none is named", async () => {
    const { controller, persisted } = setup([]);
    await controller.setWorldTime({
      daylight_cycle: 0.5,
      admin_uid: ADMIN_UID,
    });
    expect(persisted[0]!.world_id).toBeNull();
  });

  test("rebases each updated world's clock onto the time it was set to", async () => {
    const appliedAt: number = Date.now();
    const { controller, rebased } = setup([
      worldWithOverride("lorahworld", MIDNIGHT_PHASE, appliedAt),
      worldWithOverride("other_world", NOON_PHASE, appliedAt),
    ]);
    await controller.setWorldTime({
      daylight_cycle: MIDNIGHT_PHASE,
      admin_uid: ADMIN_UID,
    });

    expect(rebased.map((r) => r.world_id)).toEqual([
      "lorahworld",
      "other_world",
    ]);
    // Each world reads exactly the phase it was set to at the moment it was set.
    expect(
      getWorldTimeOfDayPhase(appliedAt - rebased[0]!.epoch, DAY_LENGTH_MS),
    ).toBeCloseTo(MIDNIGHT_PHASE);
    expect(
      getWorldTimeOfDayPhase(appliedAt - rebased[1]!.epoch, DAY_LENGTH_MS),
    ).toBeCloseTo(NOON_PHASE);
  });

  test("returns the worlds that were updated (empty for an unknown world)", async () => {
    const { controller, rebased } = setup([]);
    const updated = await controller.setWorldTime({
      daylight_cycle: 0.25,
      world: "no_such_world",
      admin_uid: ADMIN_UID,
    });
    expect(updated).toEqual([]);
    expect(rebased).toHaveLength(0);
  });

  test("still succeeds for a world that is not currently loaded", async () => {
    const appliedAt: number = Date.now();
    const { controller, rebased } = setup([
      worldWithOverride("other_world", NOON_PHASE, appliedAt),
    ]);
    const updated = await controller.setWorldTime({
      daylight_cycle: NOON_PHASE,
      world: "other_world",
      admin_uid: ADMIN_UID,
    });
    // The persisted override is the deliverable; the world manager reporting
    // "no worker" just means it will start there when it next boots.
    expect(updated).toHaveLength(1);
    expect(rebased).toHaveLength(1);
  });
});
