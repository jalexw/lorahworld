// FarmingE2E.test.ts
//
// Farming end to end: the farm test world served by the real game loop —
// its wheat and hives streamed in with their chunks — and a player who
// walks up and harvests, tills and sows through real inputs, while the
// world's own farming step grows what is left standing.

import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  type BlockCellPosition,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import {
  FARM_BLOCK_DEFINITIONS,
  getFarmingUpdateIntervalTicks,
} from "@lorahworld/common/Farming";
import {
  FarmTestWorld,
  farmTestWorldLayout,
} from "@lorahworld/common/TestWorlds";
import {
  makeTestWorldHarness,
  server_config,
  type ITestWorldHarness,
} from "@/tests/test-world-harness";

const farm = farmTestWorldLayout();

function blockAt(harness: ITestWorldHarness, cell: BlockCellPosition) {
  return harness.state.blocks.blocks[blockCellKey(...cell)];
}

/** Stand the player beside a cell, within reach of it. */
function walkUpTo(harness: ITestWorldHarness, cell: BlockCellPosition): void {
  harness.teleport([cell[0] + 0.5, 0, cell[2] - 1.5]);
}

/**
 * Step onto the cell the harvest popped out of (non-solid, so the player
 * can stand in it) and run ticks until every dropped item has been picked
 * up (or give up).
 */
function collectDrops(harness: ITestWorldHarness, cell: BlockCellPosition): void {
  harness.teleport([cell[0] + 0.5, 0, cell[2] + 0.5]);
  for (let i = 0; i < server_config.tickrate * 4; i++) {
    if (Object.keys(harness.state.dropped_items).length === 0) {
      return;
    }
    harness.runTick();
  }
}

function countInInventory(harness: ITestWorldHarness, item_type_id: string): number {
  return (harness.state.player_inventories[harness.uid]?.slots ?? []).reduce(
    (total, slot) => total + (slot?.item_type_id === item_type_id ? slot.quantity : 0),
    0,
  );
}

describe("farming e2e (farm test world)", () => {
  test("the farm streams in with its stages, and a full hive is harvested for honey", () => {
    const harness = makeTestWorldHarness(FarmTestWorld);
    harness.spawn();
    const full = farm.hives[4]!;
    walkUpTo(harness, full);
    expect(blockAt(harness, full)?.growth_stage).toBe(4);
    expect(blockAt(harness, farm.wheat[0]!)?.growth_stage).toBe(0);

    harness.runTick([
      { type: "harvestBlock", uid: harness.uid, position: full, timestamp: Date.now() },
    ]);
    expect(blockAt(harness, full)?.growth_stage).toBe(0);
    collectDrops(harness, full);
    expect(countInInventory(harness, "honey")).toBeGreaterThanOrEqual(1);
    expect(harness.state.player_skills[harness.uid]?.botany?.experience).toBe(
      FARM_BLOCK_DEFINITIONS.BEE_HIVE.harvest.experience,
    );
  });

  test("ripe wheat is harvested and replanted; bare soil is sown", () => {
    const harness = makeTestWorldHarness(FarmTestWorld);
    harness.spawn();
    const ripe = farm.wheat[4]!;
    walkUpTo(harness, ripe);
    harness.state.player_inventories[harness.uid]!.slots[1] = createInventoryItem(
      "wheat_seeds",
      Date.now(),
      3,
    );
    harness.runTick([
      { type: "harvestBlock", uid: harness.uid, position: ripe, timestamp: Date.now() },
      {
        type: "plantSeed",
        uid: harness.uid,
        position: farm.bare_soil,
        inventory_slot: 1,
        timestamp: Date.now(),
      },
    ]);
    expect(blockAt(harness, ripe)).toMatchObject({ block_type: "WHEAT", growth_stage: 0 });
    expect(blockAt(harness, farm.bare_soil)).toMatchObject({ block_type: "WHEAT", growth_stage: 0 });
    collectDrops(harness, ripe);
    expect(countInInventory(harness, "wheat")).toBeGreaterThanOrEqual(1);
  });

  test("the world grows the farm on its own: hives by the flowers fill faster than the lone hive", () => {
    const harness = makeTestWorldHarness(FarmTestWorld);
    harness.spawn();
    // Empty both an in-bed hive and the lone one, then let the world run
    walkUpTo(harness, farm.hives[4]!);
    harness.runTick([
      { type: "harvestBlock", uid: harness.uid, position: farm.hives[4]!, timestamp: Date.now() },
    ]);
    walkUpTo(harness, farm.lone_hive);
    harness.runTick([
      { type: "harvestBlock", uid: harness.uid, position: farm.lone_hive, timestamp: Date.now() },
    ]);
    expect(blockAt(harness, farm.hives[4]!)?.growth_stage).toBe(0);
    expect(blockAt(harness, farm.lone_hive)?.growth_stage).toBe(0);
    // Less than one stage's worth at the base pace, more than one among flowers
    const interval = getFarmingUpdateIntervalTicks(server_config.tickrate);
    const seconds = Math.ceil(FARM_BLOCK_DEFINITIONS.BEE_HIVE.stage_growth_seconds * 0.8);
    for (let i = 0; i < seconds * interval; i++) {
      harness.runTick();
    }
    expect(blockAt(harness, farm.hives[4]!)?.growth_stage).toBeGreaterThanOrEqual(1);
    expect(blockAt(harness, farm.lone_hive)?.growth_stage).toBe(0);
  });
});
