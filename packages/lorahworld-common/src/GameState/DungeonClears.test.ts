import { describe, expect, test } from "bun:test";
import {
  DUNGEON_TEST_PLAYER,
  dungeonBuilder,
  flatOverworldBuilder,
  joinRequestFor,
} from "@/tests/dungeon-test-world";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { dungeonTypeIds, type DungeonTypeId } from "@/Dungeons";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { restoreJoinRecords, snapshotPlayerState } from "./player-persistence";
import {
  dungeonLayoutForState,
  findDungeonPortalSpotNear,
  openDungeonPortalSite,
  playerDungeonsCleared,
  resolveOpenDungeonPortal,
  type IDungeonPortalSiteOpts,
} from "./simulation/dungeon";
import type { TDungeonLogEntry } from "./simulation/dungeon/dungeon-log";

const UID = DUNGEON_TEST_PLAYER;
const ALL_BUT_THE_CASTLE: DungeonTypeId[] = dungeonTypeIds.filter((id) => id !== "demon_castle");

function killTheRoster(state: ILorahworldServerGameState): void {
  const layout = dungeonLayoutForState(state)!;
  state.dungeon!.slain_spawn_ids = layout.monsters.map((spawn) => spawn.spawn_id);
  for (const mob of Object.values(state.mobs)) {
    if (mob.dungeon_spawn_id !== undefined) {
      delete state.mobs[mob.mob_id];
    }
  }
}

function riftOpts(state: ILorahworldServerGameState, roll: () => number): IDungeonPortalSiteOpts {
  return {
    state,
    config: MockServerConfig,
    logger,
    livingPlayers: [UID],
    log: () => {},
    logBlockEdit: () => {},
    roll,
  };
}

describe("clearing a dungeon", () => {
  test("credits everyone in it, and tells them how far they are from the Demon King's Castle", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    builder.drainDungeonLog();
    killTheRoster(state);
    builder.advanceDungeon();
    expect(playerDungeonsCleared(state, UID)).toEqual(["old_crypt"]);
    const lines = builder
      .drainDungeonLog()
      .filter((entry): entry is Extract<TDungeonLogEntry, { kind: "worldMessage" }> => entry.kind === "worldMessage" && !!entry.to_uids);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.to_uids).toEqual([UID]);
    expect(lines[0]!.message).toContain(`1 of ${ALL_BUT_THE_CASTLE.length}`);
    // Cleared once, credited once
    builder.advanceDungeon();
    expect(builder.drainDungeonLog().filter((entry) => entry.kind === "worldMessage")).toHaveLength(0);
  });

  test("credits nobody watching as a spectator", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    state.player_game_modes = { [UID]: "spectator" };
    killTheRoster(state);
    builder.advanceDungeon();
    expect(playerDungeonsCleared(state, UID)).toEqual([]);
  });

  test("goes with the character: snapshotted as they leave, restored as they join anywhere", () => {
    const builder = dungeonBuilder({ dungeon_type_id: "barrow" });
    builder.advanceDungeon();
    const state = builder.exportState();
    killTheRoster(state);
    builder.advanceDungeon();
    const snapshot = snapshotPlayerState(state, UID)!;
    expect(snapshot.state.dungeons_cleared).toEqual(["barrow"]);
    builder.leaveGame(UID);
    expect(state.player_dungeons_cleared?.[UID]).toBeUndefined();

    expect(restoreJoinRecords(snapshot.state, "lorahworld", null).dungeons_cleared).toEqual(["barrow"]);
    expect(restoreJoinRecords(null, "lorahworld", null).dungeons_cleared).toEqual([]);
    const overworld = flatOverworldBuilder();
    const returning = "33333333-3333-4333-8333-333333333333";
    overworld.joinGame(joinRequestFor(returning, { persisted_state: snapshot.state }));
    expect(playerDungeonsCleared(overworld.exportState(), returning)).toEqual(["barrow"]);
  });

  test("is left out of the snapshot of a character who has cleared none", () => {
    const state = flatOverworldBuilder().exportState();
    expect(snapshotPlayerState(state, UID)!.state).not.toHaveProperty("dungeons_cleared");
  });
});

describe("a rift to the Demon King's Castle", () => {
  // The top of every roll: the last dungeon open to the player
  const topRoll = (): number => 0.9999;

  function openRiftNear(state: ILorahworldServerGameState): string {
    const opts = riftOpts(state, topRoll);
    const plan = findDungeonPortalSpotNear(state, MockServerConfig.chunk_size, [UID], state.player_positions[UID]!.position)!;
    const world = openDungeonPortalSite(opts, plan, { near_uid: UID });
    return state.dungeon_portal_sites[world]!.dungeon_type_id;
  }

  test("never opens near a player who has yet to clear every other dungeon", () => {
    const state = flatOverworldBuilder().exportState();
    expect(openRiftNear(state)).not.toBe("demon_castle");
    state.player_dungeons_cleared = { [UID]: ALL_BUT_THE_CASTLE.slice(1) };
    expect(openRiftNear(state)).not.toBe("demon_castle");
  });

  test("may open near one who has cleared them all", () => {
    const state = flatOverworldBuilder().exportState();
    state.player_dungeons_cleared = { [UID]: ALL_BUT_THE_CASTLE };
    expect(openRiftNear(state)).toBe("demon_castle");
  });

  test("is still the admin's to open by name, but not by chance for someone short", () => {
    const state = flatOverworldBuilder().exportState();
    const opts = riftOpts(state, topRoll);
    const named = resolveOpenDungeonPortal(opts, {
      type: "openDungeonPortal",
      request_id: "a",
      uid: UID,
      dungeon_type_id: "demon_castle",
    });
    expect(named).toMatchObject({ ok: true, dungeon_type_id: "demon_castle" });
    const rolled = resolveOpenDungeonPortal(opts, { type: "openDungeonPortal", request_id: "b", uid: UID });
    expect(rolled).toMatchObject({ ok: true });
    expect(rolled.ok && rolled.type === "openDungeonPortal" ? rolled.dungeon_type_id : null).not.toBe("demon_castle");
  });
});
