import { describe, expect, test } from "bun:test";
import {
  DUNGEON_TEST_PLAYER,
  DUNGEON_TEST_RETURN_POSITION,
  DUNGEON_TEST_RETURN_WORLD,
  dungeonBuilder,
} from "@/tests/dungeon-test-world";
import MockServerConfig from "@/tests/MockServerConfig";
import { secondsToTicks, MOB_SPAWN_INTERVAL_SECONDS } from "@/Combat/combat-constants";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { isPersistedBlockEdit } from "@/Blocks/BlockEditLogEntry";
import {
  blockCellChunkId,
  blockCellCenter,
  createWorldBlock,
  isBlockCellWithinInteractionReach,
  type BlockCellPosition,
} from "@/Blocks/Block";
import {
  dungeonGateLayout,
  dungeonTileCentre,
  dungeonTileFloorCell,
  resolveDungeonLayout,
} from "@/Dungeons";
import { dungeonHoardFacing, dungeonHoardTile } from "@/Dungeons/dungeon-hoard";
import { isDungeonTileWalkable } from "@/Dungeons/dungeon-navigation";
import { exitGateRoomTiles } from "@/Dungeons/parse-dungeon-map";
import { listDungeonTypeDefinitions } from "@/Dungeons/dungeons/registry";
import { findSkillTaughtByGrimoire } from "@/SkillTrees";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { dungeonExitGatePlan, dungeonStatusForState } from "./simulation/dungeon";
import { detectPortalContacts } from "./simulation/detect-portal-contacts";
import type { TDungeonLogEntry } from "./simulation/dungeon/dungeon-log";

function layoutOf(state: ILorahworldServerGameState) {
  return resolveDungeonLayout(state.dungeon!.dungeon_type_id, hashStringToSeed(state.world));
}

function rosterMobs(state: ILorahworldServerGameState) {
  return Object.values(state.mobs).filter((mob) => mob.dungeon_spawn_id !== undefined);
}

function kill(state: ILorahworldServerGameState, spawn_ids: readonly number[]): void {
  for (const mob of Object.values(state.mobs)) {
    if (mob.dungeon_spawn_id !== undefined && spawn_ids.includes(mob.dungeon_spawn_id)) {
      delete state.mobs[mob.mob_id];
    }
  }
}

describe("a dungeon's roster", () => {
  test("is posted once an adventurer is inside: every monster on its tile, at home there", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    const layout = layoutOf(state);
    const mobs = rosterMobs(state);
    expect(mobs).toHaveLength(layout.monsters.length);
    for (const spawn of layout.monsters) {
      const mob = mobs.find((candidate) => candidate.dungeon_spawn_id === spawn.spawn_id)!;
      expect(mob.mob_type_id).toBe(spawn.mob_type_id);
      expect(mob.position).toEqual(dungeonTileCentre(spawn.tile));
      expect(mob.home_position).toEqual(dungeonTileCentre(spawn.tile));
    }
    // Posting is not progress: nothing to save yet
    expect(builder.drainDungeonLog()).toEqual([]);
    // ...and posting again posts nobody twice
    builder.advanceDungeon();
    expect(rosterMobs(builder.exportState())).toHaveLength(layout.monsters.length);
  });

  test("waits for someone to arrive", () => {
    const builder = dungeonBuilder({ join: false });
    builder.advanceDungeon();
    expect(rosterMobs(builder.exportState())).toHaveLength(0);
  });

  test("only puts monsters where the world has been streamed in", () => {
    const builder = dungeonBuilder({ stream_radius: 0 });
    builder.advanceDungeon();
    const state = builder.exportState();
    const chunk_size = MockServerConfig.chunk_size;
    for (const spawn of layoutOf(state).monsters) {
      const [x, , z] = dungeonTileFloorCell(spawn.tile);
      const streamed = !!state.terrain.chunks[blockCellChunkId(x, z, chunk_size)];
      const posted = rosterMobs(state).some((mob) => mob.dungeon_spawn_id === spawn.spawn_id);
      expect(posted).toBe(streamed);
    }
  });

  test("lands an arriving (or respawning) adventurer in the entry hall", () => {
    const state = dungeonBuilder().exportState();
    const position = state.player_positions[DUNGEON_TEST_PLAYER]!.position;
    const entry = layoutOf(state).entry.map((tile) => dungeonTileCentre(tile));
    expect(entry.some(([x, , z]) => x === position[0] && z === position[2])).toBe(true);
  });

  test("is all there is: the ambient spawner leaves a dungeon alone", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    const before = Object.keys(state.mobs).length;
    for (let i = 0; i < secondsToTicks(MOB_SPAWN_INTERVAL_SECONDS, MockServerConfig.tickrate) * 3; i++) {
      builder.maybeSpawnMobs();
      state.server_tick += 1;
    }
    expect(Object.keys(state.mobs)).toHaveLength(before);
    expect(state.next_mob_spawn_tick).toBeUndefined();
  });
});

describe("clearing a dungeon", () => {
  test("counts the fallen, saving the slain as progress", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    kill(builder.exportState(), [3, 0]);
    builder.advanceDungeon();
    expect(builder.drainDungeonLog()).toEqual([
      { kind: "dungeonProgress", progress: { slain_spawn_ids: [0, 3], cleared: false } },
    ]);
    builder.advanceDungeon();
    expect(builder.drainDungeonLog()).toEqual([]);
    const state = builder.exportState();
    const layout = layoutOf(state);
    expect(dungeonStatusForState(state)).toEqual({
      objective_id: "slay_all",
      monsters_total: layout.monsters.length,
      monsters_slain: 2,
      targets_total: layout.monsters.length,
      targets_slain: 2,
      targets_remaining: layout.monsters
        .filter((spawn) => spawn.spawn_id !== 0 && spawn.spawn_id !== 3)
        .map((spawn) => spawn.mob_type_id),
      cleared: false,
    });
    // The slain stay slain
    expect(rosterMobs(state).some((mob) => mob.dungeon_spawn_id === 0)).toBe(false);
  });

  test("the last monster falling opens the way out, back to where the adventurers came in", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    builder.drainBlockEdits();
    kill(state, layoutOf(state).monsters.map((spawn) => spawn.spawn_id));
    builder.advanceDungeon();

    const log: readonly TDungeonLogEntry[] = builder.drainDungeonLog();
    // The world hears the dungeon fall; the adventurer hears how far that takes them (DungeonClears.test.ts)
    expect(log.map((entry) => entry.kind)).toEqual(["worldMessage", "worldMessage", "dungeonProgress"]);
    expect(log[0]).not.toHaveProperty("to_uids");
    expect(log[1]).toMatchObject({ to_uids: [DUNGEON_TEST_PLAYER] });
    expect(log[2]).toMatchObject({ progress: { cleared: true } });
    expect(state.dungeon!.cleared).toBe(true);

    const plan = dungeonExitGatePlan(layoutOf(state));
    const rift = getWorldBlock(state.blocks, plan.anchor)!;
    expect(rift.block_type).toBe("DUNGEON_PORTAL");
    expect(rift.portal_destination).toBe(DUNGEON_TEST_RETURN_WORLD);
    const edits = builder.drainBlockEdits();
    // The arch, and the hoard chest beside it
    expect(edits).toHaveLength(dungeonGateLayout(plan).length + 1);
    // The arch is the world's doing, and never persisted
    expect(edits.every((edit) => edit.kind === "blockPlaced" && edit.by_uid === null)).toBe(true);
    expect(edits.filter(isPersistedBlockEdit)).toHaveLength(0);

    // Stepping into the rift carries the player back in front of the rift they came in by
    state.player_positions[DUNGEON_TEST_PLAYER]!.position = [
      blockCellCenter(plan.anchor[0]),
      plan.anchor[1],
      blockCellCenter(plan.anchor[2]),
    ];
    expect(detectPortalContacts(state)).toEqual([
      {
        uid: DUNGEON_TEST_PLAYER,
        destination_world_id: DUNGEON_TEST_RETURN_WORLD,
        arrival_position: DUNGEON_TEST_RETURN_POSITION,
      },
    ]);
  });

  test("a cleared dungeon leaves its hoard beside the way out: a chest holding a grimoire, put there once", () => {
    const builder = dungeonBuilder();
    builder.advanceDungeon();
    const state = builder.exportState();
    kill(state, layoutOf(state).monsters.map((spawn) => spawn.spawn_id));
    builder.advanceDungeon();
    builder.drainBlockEdits();

    const layout = layoutOf(state);
    const tile = dungeonHoardTile(layout)!;
    expect(tile).not.toBeNull();
    const chest = getWorldBlock(state.blocks, dungeonTileFloorCell(tile))!;
    expect(chest.block_type).toBe("CHEST");
    expect(chest.facing).toBe(dungeonHoardFacing(layout, tile));
    const stacks = (chest.contents ?? []).filter((item) => item !== null);
    expect(stacks.some((item) => findSkillTaughtByGrimoire(item!.item_type_id) !== null)).toBe(true);
    // Clear of the arch and its approaches
    expect(
      exitGateRoomTiles(layout.exit).some(([col, row]) => col === tile[0] && row === tile[1]),
    ).toBe(false);

    // Looted or not, it is never put there again
    builder.advanceDungeon();
    expect(builder.drainBlockEdits()).toEqual([]);
  });

  test("every dungeon's every roll has room for its hoard, reached on foot from the way out", () => {
    for (const dungeon of listDungeonTypeDefinitions()) {
      for (const seed of [1, 2, 3, 42, 1337]) {
        const layout = resolveDungeonLayout(dungeon.dungeon_type_id, seed);
        const tile = dungeonHoardTile(layout);
        expect(tile).not.toBeNull();
        expect(isDungeonTileWalkable(layout, tile![0], tile![1])).toBe(true);
      }
    }
  });

  test("a dungeon booted with progress posts only the living, and a cleared one only its way out", () => {
    const halfway = dungeonBuilder({ slain_spawn_ids: [0, 1, 2] });
    halfway.advanceDungeon();
    const ids = rosterMobs(halfway.exportState()).map((mob) => mob.dungeon_spawn_id);
    expect(ids).not.toContain(0);
    expect(ids).not.toContain(2);
    expect(ids).toContain(3);

    const total = layoutOf(halfway.exportState()).monsters.length;
    const cleared = dungeonBuilder({
      slain_spawn_ids: Array.from({ length: total }, (_, index) => index),
      cleared: true,
    });
    cleared.advanceDungeon();
    const state = cleared.exportState();
    expect(rosterMobs(state)).toHaveLength(0);
    expect(cleared.drainDungeonLog()).toEqual([]);
    expect(getWorldBlock(state.blocks, dungeonExitGatePlan(layoutOf(state)).anchor)?.block_type).toBe(
      "DUNGEON_PORTAL",
    );
  });

  test("a peaceful dungeon keeps its monsters out, so it stands cleared", () => {
    const builder = dungeonBuilder({ mob_spawning: "peaceful" });
    builder.advanceDungeon();
    const state = builder.exportState();
    expect(rosterMobs(state)).toHaveLength(0);
    expect(state.dungeon!.cleared).toBe(true);
  });
});

describe("a dungeon whose objective is its boss", () => {
  test("stays shut however many fall while the Demon King stands, and opens the moment he falls", () => {
    const builder = dungeonBuilder({ dungeon_type_id: "demon_castle" });
    builder.advanceDungeon();
    const state = builder.exportState();
    const layout = layoutOf(state);
    const boss = layout.monsters.find((spawn) => spawn.boss)!;
    expect(boss.mob_type_id).toBe("demon_king");
    expect(rosterMobs(state)).toHaveLength(layout.monsters.length);
    expect(dungeonStatusForState(state)).toMatchObject({
      objective_id: "slay_bosses",
      targets_total: 1,
      targets_slain: 0,
      targets_remaining: ["demon_king"],
    });

    // Every last one of his servants
    kill(state, layout.monsters.filter((spawn) => !spawn.boss).map((spawn) => spawn.spawn_id));
    builder.advanceDungeon();
    expect(state.dungeon!.cleared).toBe(false);
    expect(builder.drainDungeonLog().map((entry) => entry.kind)).toEqual(["dungeonProgress"]);
    expect(dungeonStatusForState(state)).toMatchObject({
      monsters_slain: layout.monsters.length - 1,
      targets_slain: 0,
      cleared: false,
    });

    kill(state, [boss.spawn_id]);
    builder.advanceDungeon();
    expect(state.dungeon!.cleared).toBe(true);
    const log = builder.drainDungeonLog();
    expect(log[0]).toEqual({
      kind: "worldMessage",
      message:
        "The Demon King has fallen! The Demon King's Castle is conquered — a rift back to the surface has opened.",
    });
    expect(getWorldBlock(state.blocks, dungeonExitGatePlan(layout).anchor)?.block_type).toBe("DUNGEON_PORTAL");
  });

  test("leaves the king's servants standing when he falls first", () => {
    const builder = dungeonBuilder({ dungeon_type_id: "demon_castle" });
    builder.advanceDungeon();
    const state = builder.exportState();
    const layout = layoutOf(state);
    kill(state, layout.monsters.filter((spawn) => spawn.boss).map((spawn) => spawn.spawn_id));
    builder.advanceDungeon();
    expect(state.dungeon!.cleared).toBe(true);
    expect(rosterMobs(state)).toHaveLength(layout.monsters.length - 1);
    expect(dungeonStatusForState(state)).toMatchObject({
      monsters_slain: 1,
      targets_slain: 1,
      targets_remaining: [],
      cleared: true,
    });
    // ...and they still count as they fall
    kill(state, [layout.monsters.find((spawn) => !spawn.boss)!.spawn_id]);
    builder.advanceDungeon();
    expect(dungeonStatusForState(state)).toMatchObject({ monsters_slain: 2 });
  });

  test("puts its arrivals on the shore before the drawbridge", () => {
    const state = dungeonBuilder({ dungeon_type_id: "demon_castle" }).exportState();
    const position = state.player_positions[DUNGEON_TEST_PLAYER]!.position;
    const entry = layoutOf(state).entry.map((tile) => dungeonTileCentre(tile));
    expect(entry.some(([x, , z]) => x === position[0] && z === position[2])).toBe(true);
    expect(position[1]).toBe(0);
  });
});

describe("dungeon walls", () => {
  test("stand because nobody may build in a dungeon, not because of what they are", () => {
    const builder = dungeonBuilder();
    const state = builder.exportState();
    const position = state.player_positions[DUNGEON_TEST_PLAYER]!.position;
    // The nearest wall cell to the player
    const wall = Object.values(state.blocks.blocks)
      .filter((block) => block.block_type === "DUNGEON_WALL")
      .sort(
        (a, b) =>
          Math.hypot(a.position[0] - position[0], a.position[2] - position[2]) -
          Math.hypot(b.position[0] - position[0], b.position[2] - position[2]),
      )[0]!;
    expect(isBlockCellWithinInteractionReach(position, wall.position)).toBe(true);
    const startBreaking = (cell: BlockCellPosition): void =>
      builder.applyStartBreakingBlock({
        type: "startBreakingBlock",
        uid: DUNGEON_TEST_PLAYER,
        position: cell,
        inventory_slot: 0,
        timestamp: Date.now(),
      });
    startBreaking(wall.position);
    expect(state.block_breaking[DUNGEON_TEST_PLAYER]).toBeUndefined();
    expect(builder.drainBlockEdits()).toEqual([]);
    // ...nor would an ordinary stone block in the same spot
    const wallBlock = getWorldBlock(state.blocks, wall.position)!;
    setWorldBlock(state.blocks, createWorldBlock("STONE", wall.position), MockServerConfig.chunk_size);
    startBreaking(wall.position);
    expect(state.block_breaking[DUNGEON_TEST_PLAYER]).toBeUndefined();
    // An admin opening the dungeon to building lets the wall crack like any stone
    setWorldBlock(state.blocks, wallBlock, MockServerConfig.chunk_size);
    builder.applySetBuilding({ type: "setBuilding", building: "enabled" });
    startBreaking(wall.position);
    expect(state.block_breaking[DUNGEON_TEST_PLAYER]).toBeDefined();
  });
});
