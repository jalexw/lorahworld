import { describe, expect, test } from "bun:test";
import { z } from "zod";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createLorahworldGameStateSchema from "./game-state-schema";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { TerrainType } from "@/Terrain/Terrain";
import { DefaultCharacterAppearance } from "@/player";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { FARM_BLOCK_DEFINITIONS } from "@/Farming/farm-registry";
import { getFarmStageGrowthTicks, getFarmingUpdateIntervalTicks } from "@/Farming/farm-growth";
import { WHEAT_WATER_BONUS } from "@/Farming/farm-blocks/wheat";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";

const UID = "11111111-1111-4111-8111-111111111111";
const config = MockServerConfig;
const HOE_SLOT = 0;
const SEED_SLOT = 1;
const EMPTY_SLOT = 5;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A flat tile of terrain at height 0 covering one chunk's footprint. */
function addTerrainTile(
  state: ILorahworldServerGameState,
  chunk: [number, number],
  terrain_type: TerrainType,
  height: number = 0,
): void {
  const id = crypto.randomUUID();
  const size = config.chunk_size;
  state.terrain.terrains[id] = {
    type: "terrain",
    id,
    terrain_type,
    geometry_type: "flat",
    width: size,
    length: size,
    origin: [chunk[0] * size, height, chunk[1] * size],
  };
  const key = `(${chunk[0]},${chunk[1]})` as const;
  state.terrain.chunks[key] = [...(state.terrain.chunks[key] ?? []), id];
}

/** A player standing on a grassy chunk, with a hoe and seeds in hand. */
function farmer(): { builder: IGameStateBuilder; state: ILorahworldServerGameState } {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  addTerrainTile(state, [0, 0], "GRASS");
  state.player_positions[UID]!.position = [0.5, 0, 0.5];
  giveInventoryItem(state, UID, "hoe", 1, HOE_SLOT);
  giveInventoryItem(state, UID, "wheat_seeds", 10, SEED_SLOT);
  return { builder, state };
}

const now = () => Date.now();
const till = (position: BlockCellPosition, inventory_slot = HOE_SLOT) =>
  ({ type: "tillSoil", uid: UID, position, inventory_slot, timestamp: now() }) as const;
const plant = (position: BlockCellPosition, inventory_slot = SEED_SLOT) =>
  ({ type: "plantSeed", uid: UID, position, inventory_slot, timestamp: now() }) as const;
const harvest = (position: BlockCellPosition) =>
  ({ type: "harvestBlock", uid: UID, position, timestamp: now() }) as const;

/** Run the farming step over `seconds` of farming updates. */
function growFor(builder: IGameStateBuilder, state: ILorahworldServerGameState, seconds: number): void {
  const interval = getFarmingUpdateIntervalTicks(config.tickrate);
  for (let i = 0; i < seconds; i++) {
    state.server_tick += interval;
    builder.advanceFarming();
  }
}

function droppedItemTotals(state: ILorahworldServerGameState): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const dropped of Object.values(state.dropped_items)) {
    totals[dropped.item.item_type_id] = (totals[dropped.item.item_type_id] ?? 0) + dropped.item.quantity;
  }
  return totals;
}

describe("tilling and sowing", () => {
  test("a hoe tills grass into soil, and seeds sow wheat on it", () => {
    const { builder, state } = farmer();
    builder.applyTillSoil(till([2, 0, 0]));
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("TILLED_SOIL");
    builder.applyPlantSeed(plant([2, 0, 0]));
    const crop = getWorldBlock(state.blocks, [2, 0, 0]);
    expect(crop?.block_type).toBe("WHEAT");
    expect(crop?.growth_stage).toBe(0);
    expect(state.blocks.growth_progress["2,0,0"]).toBe(0);
    expect(state.player_inventories[UID]!.slots[SEED_SLOT]!.quantity).toBe(9);
    expect(builder.drainBlockEdits().map((edit) => edit.kind)).toEqual(["blockPlaced", "blockPlaced"]);
    // The state stays schema-valid with farm blocks in it
    expect(createLorahworldGameStateSchema(z).safeParse(builder.exportState()).success).toBe(true);
  });

  test("nothing happens without a hoe, off the ground, or sowing on bare grass", () => {
    const { builder, state } = farmer();
    builder.applyTillSoil(till([2, 0, 0], EMPTY_SLOT));
    builder.applyTillSoil(till([2, 1, 0]));
    builder.applyPlantSeed(plant([3, 0, 0]));
    builder.applyTillSoil(till([20, 0, 0])); // out of reach
    expect(Object.keys(state.blocks.blocks)).toHaveLength(0);
    expect(state.player_inventories[UID]!.slots[SEED_SLOT]!.quantity).toBe(10);
  });

  test("tilling a tuft of grass clears it and drops it", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("TALL_GRASS", [2, 0, 0]), config.chunk_size);
    builder.applyTillSoil(till([2, 0, 0]));
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("TILLED_SOIL");
    expect(droppedItemTotals(state).tall_grass).toBe(1);
  });
});

describe("growth", () => {
  test("wheat ripens after its stages' worth of ticks, stage by stage", () => {
    const { builder, state } = farmer();
    builder.applyTillSoil(till([2, 0, 0]));
    builder.applyPlantSeed(plant([2, 0, 0]));
    builder.drainBlockEdits();
    const wheat = FARM_BLOCK_DEFINITIONS.WHEAT;
    const stage_seconds = getFarmStageGrowthTicks(wheat, config.tickrate) / config.tickrate;
    growFor(builder, state, stage_seconds - 1);
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(0);
    growFor(builder, state, 1);
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(1);
    const edits: TBlockEditLogEntry[] = [...builder.drainBlockEdits()];
    expect(edits).toHaveLength(1);
    expect(edits[0]).toMatchObject({ kind: "blockUpdated", by_uid: null });
    growFor(builder, state, stage_seconds * 10);
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(4);
    expect(builder.drainBlockEdits()).toHaveLength(3); // stages 2, 3, 4 and no more
  });

  test("wheat beside the sea grows faster than wheat on dry land", () => {
    const { builder, state } = farmer();
    addTerrainTile(state, [-1, 0], "OCEAN", -1);
    // [0, 0, 0] is a cell from the sea's edge; [8, 0, 0] is beyond reach of it
    for (const x of [0, 8]) {
      setWorldBlock(state.blocks, createWorldBlock("WHEAT", [x, 0, 0]), config.chunk_size);
    }
    const stage_seconds = FARM_BLOCK_DEFINITIONS.WHEAT.stage_growth_seconds;
    growFor(builder, state, Math.ceil(stage_seconds / (1 + WHEAT_WATER_BONUS)));
    expect(getWorldBlock(state.blocks, [0, 0, 0])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [8, 0, 0])?.growth_stage).toBe(0);
  });

  test("a fountain or a trough of still water waters the wheat beside it", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("FOUNTAIN", [0, 0, 0]), config.chunk_size);
    setWorldBlock(state.blocks, createWorldBlock("STILL_WATER", [40, 0, 40]), config.chunk_size);
    // Beside the fountain, beside the trough, and out of reach of both
    for (const [x, z] of [[2, 0], [42, 40], [20, 20]] as const) {
      setWorldBlock(state.blocks, createWorldBlock("WHEAT", [x, 0, z]), config.chunk_size);
    }
    const stage_seconds = FARM_BLOCK_DEFINITIONS.WHEAT.stage_growth_seconds;
    growFor(builder, state, Math.ceil(stage_seconds / (1 + WHEAT_WATER_BONUS)));
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [42, 0, 40])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [20, 0, 20])?.growth_stage).toBe(0);
  });

  test("flowers round a hive fill it faster", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("BEE_HIVE", [0, 3, 0]), config.chunk_size);
    setWorldBlock(state.blocks, createWorldBlock("BEE_HIVE", [60, 3, 60]), config.chunk_size);
    for (let x = -2; x <= 2; x++) {
      setWorldBlock(state.blocks, createWorldBlock("DAISY", [x, 0, 2]), config.chunk_size);
    }
    const hive = FARM_BLOCK_DEFINITIONS.BEE_HIVE;
    growFor(builder, state, Math.ceil(hive.stage_growth_seconds / 1.75));
    expect(getWorldBlock(state.blocks, [0, 3, 0])?.growth_stage).toBe(1);
    expect(getWorldBlock(state.blocks, [60, 3, 60])?.growth_stage).toBe(0);
  });
});

describe("harvesting", () => {
  test("a full hive gives honey, empties, and trains botany", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("BEE_HIVE", [1, 2, 1], { growth_stage: 4 }), config.chunk_size);
    builder.applyHarvestBlock(harvest([1, 2, 1]));
    expect(getWorldBlock(state.blocks, [1, 2, 1])?.growth_stage).toBe(0);
    expect(droppedItemTotals(state).honey).toBeGreaterThanOrEqual(1);
    expect(state.player_skills[UID]?.botany?.experience).toBe(
      FARM_BLOCK_DEFINITIONS.BEE_HIVE.harvest.experience,
    );
    expect(builder.drainBlockEdits()).toEqual([
      expect.objectContaining({ kind: "blockUpdated", by_uid: UID }),
    ]);
    expect(builder.drainCombatLog()).toContainEqual({ kind: "skillsUpdated", uid: UID });
    // An empty hive has nothing to give
    builder.applyHarvestBlock(harvest([1, 2, 1]));
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });

  test("right-click harvesting ripe wheat replants it", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("WHEAT", [2, 0, 0], { growth_stage: 4 }), config.chunk_size);
    builder.applyHarvestBlock(harvest([2, 0, 0]));
    const replanted = getWorldBlock(state.blocks, [2, 0, 0]);
    expect(replanted?.block_type).toBe("WHEAT");
    expect(replanted?.growth_stage).toBe(0);
    expect(droppedItemTotals(state).wheat).toBeGreaterThanOrEqual(1);
  });

  test("breaking ripe wheat yields the harvest and its seed, leaving the soil", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("WHEAT", [2, 0, 0], { growth_stage: 4 }), config.chunk_size);
    builder.applyStartBreakingBlock({
      type: "startBreakingBlock",
      uid: UID,
      position: [2, 0, 0],
      inventory_slot: EMPTY_SLOT,
      timestamp: now(),
    });
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("TILLED_SOIL");
    const totals = droppedItemTotals(state);
    expect(totals.wheat).toBeGreaterThanOrEqual(1);
    expect(totals.wheat_seeds).toBeGreaterThanOrEqual(1);
    expect(builder.drainBlockEdits().map((edit) => edit.kind)).toEqual(["blockBroken", "blockPlaced"]);
    expect(state.player_skills[UID]?.botany?.experience).toBeGreaterThan(0);
  });

  test("breaking unripe wheat gives the seed back and earns nothing", () => {
    const { builder, state } = farmer();
    setWorldBlock(state.blocks, createWorldBlock("WHEAT", [2, 0, 0], { growth_stage: 2 }), config.chunk_size);
    builder.applyStartBreakingBlock({
      type: "startBreakingBlock",
      uid: UID,
      position: [2, 0, 0],
      inventory_slot: EMPTY_SLOT,
      timestamp: now(),
    });
    expect(droppedItemTotals(state)).toEqual({ wheat_seeds: 1 });
    expect(state.player_skills[UID]?.botany).toBeUndefined();
  });

  test("breaking the dirt under a crop breaks the crop and its soil", () => {
    const { builder, state } = farmer();
    giveInventoryItem(state, UID, "dirt_block", 1, 2);
    setWorldBlock(state.blocks, createWorldBlock("DIRT", [2, 0, 0]), config.chunk_size);
    builder.applyTillSoil(till([2, 1, 0]));
    builder.applyPlantSeed(plant([2, 1, 0]));
    expect(getWorldBlock(state.blocks, [2, 1, 0])?.block_type).toBe("WHEAT");
    builder.drainBlockEdits();
    // Mine the dirt block to completion
    builder.applyStartBreakingBlock({
      type: "startBreakingBlock",
      uid: UID,
      position: [2, 0, 0],
      inventory_slot: HOE_SLOT,
      timestamp: now(),
    });
    for (let i = 0; i < config.tickrate * 5; i++) {
      builder.advanceBlockBreaking();
    }
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    expect(getWorldBlock(state.blocks, [2, 1, 0])).toBeUndefined();
    expect(droppedItemTotals(state)).toMatchObject({ dirt_block: 1, wheat_seeds: 1 });
  });
});
