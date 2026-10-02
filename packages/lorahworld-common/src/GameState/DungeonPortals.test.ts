import { describe, expect, test } from "bun:test";
import {
  DUNGEON_TEST_PLAYER,
  dungeonBuilder,
  flatOverworldBuilder,
  joinRequestFor,
} from "@/tests/dungeon-test-world";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { secondsToTicks } from "@/Combat/combat-constants";
import { getWorldBlock } from "@/Blocks/WorldBlockData";
import { blockCellCenter } from "@/Blocks/Block";
import { createSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import {
  DUNGEON_PORTAL_LIFETIME_SECONDS,
  DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS,
  MAX_OPEN_DUNGEON_PORTALS,
  dungeonGateLayout,
} from "@/Dungeons";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { detectPortalContacts } from "./simulation/detect-portal-contacts";
import { spawnDungeonPortalsIfDue, type IDungeonPortalSiteOpts } from "./simulation/dungeon";
import type { TDungeonLogEntry } from "./simulation/dungeon/dungeon-log";

const INTERVAL = secondsToTicks(DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS, MockServerConfig.tickrate);

/** Run the rift step through one check interval, with a pinned roll. */
function runRiftCheck(
  state: ILorahworldServerGameState,
  roll: () => number,
  log: TDungeonLogEntry[] = [],
): TDungeonLogEntry[] {
  const opts: IDungeonPortalSiteOpts = {
    state,
    config: MockServerConfig,
    logger,
    livingPlayers: [DUNGEON_TEST_PLAYER],
    log: (entry) => log.push(entry),
    logBlockEdit: () => {},
    roll,
  };
  for (let i = 0; i <= INTERVAL; i++) {
    spawnDungeonPortalsIfDue(opts);
    state.server_tick += 1;
  }
  return log;
}

/** A roll stream that always lands on the low end (rifts open, first spots tried). */
function lowRolls(): () => number {
  let n = 0;
  return () => (n++ % 7) / 100;
}

function siteCells(state: ILorahworldServerGameState, dungeon_world_id: string) {
  const site = state.dungeon_portal_sites[dungeon_world_id]!;
  return dungeonGateLayout({ anchor: site.anchor, axis: site.axis });
}

describe("rifts in the overworld", () => {
  test("open now and then near a player: an arch of rift stone round a rift to a fresh dungeon", () => {
    const state = flatOverworldBuilder().exportState();
    const log = runRiftCheck(state, lowRolls());
    const [dungeon_world_id, ...others] = Object.keys(state.dungeon_portal_sites);
    expect(others).toHaveLength(0);
    const site = state.dungeon_portal_sites[dungeon_world_id!]!;
    for (const { cell, block_type } of siteCells(state, dungeon_world_id!)) {
      const block = getWorldBlock(state.blocks, cell)!;
      expect(block.block_type).toBe(block_type);
      if (block_type === "DUNGEON_PORTAL") {
        expect(block.portal_destination).toBe(dungeon_world_id);
      }
    }
    expect(Math.hypot(blockCellCenter(site.anchor[0]), blockCellCenter(site.anchor[2]))).toBeGreaterThan(10);
    expect(log.map((entry) => entry.kind)).toEqual(["dungeonPortalOpened", "worldMessage"]);
    expect(log[1]).toMatchObject({ to_uids: [DUNGEON_TEST_PLAYER] });

    // Stepping in tells the server which dungeon to make, and where its way out returns to
    state.player_positions[DUNGEON_TEST_PLAYER]!.position = [
      blockCellCenter(site.anchor[0]),
      site.anchor[1],
      blockCellCenter(site.anchor[2]),
    ];
    expect(detectPortalContacts(state)).toEqual([
      {
        uid: DUNGEON_TEST_PLAYER,
        destination_world_id: dungeon_world_id!,
        dungeon_entrance: {
          dungeon_type_id: site.dungeon_type_id,
          return_position: site.return_position,
        },
      },
    ]);
  });

  test("open no more than the cap at once, and never on a high roll", () => {
    const state = flatOverworldBuilder().exportState();
    const roll = createSeededRandom(7);
    for (let i = 0; i < 40; i++) {
      runRiftCheck(state, roll);
      expect(Object.keys(state.dungeon_portal_sites).length).toBeLessThanOrEqual(
        MAX_OPEN_DUNGEON_PORTALS,
      );
    }
    expect(Object.keys(state.dungeon_portal_sites)).toHaveLength(MAX_OPEN_DUNGEON_PORTALS);

    const unlucky = flatOverworldBuilder().exportState();
    runRiftCheck(unlucky, () => 0.99);
    expect(Object.keys(unlucky.dungeon_portal_sites)).toHaveLength(0);
  });

  test("never open where the setting says no, or inside a dungeon", () => {
    const disabled = flatOverworldBuilder({ dungeon_portals: "disabled" }).exportState();
    runRiftCheck(disabled, lowRolls());
    expect(Object.keys(disabled.dungeon_portal_sites)).toHaveLength(0);

    const dungeon = dungeonBuilder().exportState();
    expect(dungeon.dungeon_portals).toBe("disabled");
    dungeon.dungeon_portals = "enabled";
    runRiftCheck(dungeon, lowRolls());
    expect(Object.keys(dungeon.dungeon_portal_sites)).toHaveLength(0);
  });

  test("close by themselves once their time is up, taking their arch with them", () => {
    const state = flatOverworldBuilder().exportState();
    runRiftCheck(state, lowRolls());
    const [dungeon_world_id] = Object.keys(state.dungeon_portal_sites);
    const cells = siteCells(state, dungeon_world_id!);
    state.server_tick += secondsToTicks(DUNGEON_PORTAL_LIFETIME_SECONDS, MockServerConfig.tickrate);
    const log = runRiftCheck(state, () => 0.99);
    expect(state.dungeon_portal_sites).toEqual({});
    for (const { cell } of cells) {
      expect(getWorldBlock(state.blocks, cell)).toBeUndefined();
    }
    expect(log[0]).toEqual({ kind: "dungeonPortalClosed", dungeon_world_id: dungeon_world_id! });
  });

  test("an admin switching them off closes the open ones", () => {
    const builder = flatOverworldBuilder();
    const state = builder.exportState();
    runRiftCheck(state, lowRolls());
    const result = builder.applySetDungeonPortals({ type: "setDungeonPortals", dungeon_portals: "disabled" });
    expect(result.previous).toBe("enabled");
    expect(result.closed_dungeon_world_ids).toHaveLength(1);
    expect(state.dungeon_portal_sites).toEqual({});
    expect(builder.drainDungeonLog().map((entry) => entry.kind)).toContain("dungeonPortalClosed");
  });
});

describe("/rift", () => {
  test("opens a rift to the named dungeon right beside the player", () => {
    const builder = flatOverworldBuilder({ dungeon_portals: "disabled" });
    builder.applyOpenDungeonPortal({
      type: "openDungeonPortal",
      request_id: "r1",
      uid: DUNGEON_TEST_PLAYER,
      dungeon_type_id: "old_crypt",
    });
    const [result] = builder.drainAdminPlayerCommandResults();
    expect(result).toMatchObject({ ok: true, type: "openDungeonPortal", dungeon_type_id: "old_crypt" });
    const state = builder.exportState();
    if (!result?.ok || result.type !== "openDungeonPortal") throw new Error("expected a rift");
    expect(state.dungeon_portal_sites[result.dungeon_world_id]?.dungeon_type_id).toBe("old_crypt");
    const [x, , z] = result.position;
    expect(Math.hypot(blockCellCenter(x) - 0.5, blockCellCenter(z) - 0.5)).toBeLessThanOrEqual(10);
  });

  test("refuses inside a dungeon", () => {
    const builder = dungeonBuilder();
    builder.applyOpenDungeonPortal({ type: "openDungeonPortal", request_id: "r2", uid: DUNGEON_TEST_PLAYER });
    expect(builder.drainAdminPlayerCommandResults()).toEqual([
      { request_id: "r2", ok: false, code: "in_dungeon" },
    ]);
  });
});

describe("arriving through a portal", () => {
  test("a join naming where to arrive spawns the player there", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState("lorahworld");
    const builder = LorahworldServerGameStateBuilder.fromGameState({ state, config: MockServerConfig, logger });
    builder.joinGame(joinRequestFor(DUNGEON_TEST_PLAYER, { arrival_position: [40.5, 0, -12.5] }));
    builder.spawnPlayerImmediate(DUNGEON_TEST_PLAYER);
    const position = builder.exportState().player_positions[DUNGEON_TEST_PLAYER]!.position;
    expect([position[0], position[2]]).toEqual([40.5, -12.5]);
  });
});
