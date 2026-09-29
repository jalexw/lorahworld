// TestWorldsE2E.test.ts
//
// End-to-end gameplay tests over the hardcoded test worlds (see
// @lorahworld/common/TestWorlds): each test runs the real game loop — real
// join, real spawn scheduling, real chunk streaming with the test world's
// fixture generator, real movement inputs through the real physics — and
// asserts on what a player actually experiences in the world. The voxel
// bridge world exercises block collision: crossing its trench without
// falling is only possible if the player stands on the bridge's blocks.

import { describe, expect, test } from "bun:test";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { getWorldBlock } from "@lorahworld/common/Blocks";
import { getBlockBreakTicks } from "@lorahworld/common/Inventory";
import {
  MOB_SPAWN_INTERVAL_SECONDS,
  secondsToTicks,
} from "@lorahworld/common/Combat";
import {
  BridgeTestWorld,
  BRIDGE_TEST_WORLD_ID,
  bridgeTestWorldLayout,
} from "@lorahworld/common/TestWorlds";
import {
  heldInput,
  makeTestWorldHarness,
  server_config,
} from "@/tests/test-world-harness";

const chunk_size = server_config.chunk_size;
const layout = bridgeTestWorldLayout(chunk_size);

/** A held "walk east" input (camera at the legacy heading, strafing right). */
function walkEastInput(uid: string, sequence: number): ClientControlsInput {
  return heldInput(uid, sequence);
}

const MAX_WALK_TICKS = 600;

describe("voxel bridge test world e2e", () => {
  // Start on the west rim a couple of units before the trench, lined up with
  // the deck's centerline.
  const bridgeApproach: [number, number, number] = [
    layout.trench_min_x - 1.5,
    layout.rim_y,
    layout.bridge_z_cell + 0.5,
  ];

  test("joining streams the bridge's deck blocks with the trench chunk", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    for (const cell of layout.bridge_cells) {
      expect(getWorldBlock(harness.state.blocks, cell)?.block_type).toBe(
        "STONE",
      );
    }
  });

  test("the bridge world spawns no mobs: none ever appear near the player", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    expect(harness.state.mob_spawning).toBe("no-mobs");
    // Simulate well past several standard-world spawn intervals with a
    // living player in the world — a standard world would have spawned mobs
    // by now (see the 'Mob spawning' tests in the common package).
    const ticksToSimulate: number =
      secondsToTicks(MOB_SPAWN_INTERVAL_SECONDS, server_config.tickrate) * 5;
    for (let tick = 0; tick < ticksToSimulate; tick++) {
      harness.runTick();
    }
    expect(Object.keys(harness.state.mobs)).toHaveLength(0);
    expect(harness.state.next_mob_spawn_tick).toBeUndefined();
  });

  test("a player walks across the voxel bridge without falling through the floor", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    harness.teleport(bridgeApproach);

    const goal_x = layout.trench_max_x + 1;
    let lowest_y = harness.position()[1];
    let walkTicks = 0;
    while (harness.position()[0] < goal_x && walkTicks < MAX_WALK_TICKS) {
      harness.runTick([walkEastInput(harness.uid, walkTicks)]);
      lowest_y = Math.min(lowest_y, harness.position()[1]);
      walkTicks++;
    }

    // The far rim was reached...
    expect(harness.position()[0]).toBeGreaterThanOrEqual(goal_x);
    // ...without ever dropping below the deck: block collision held the
    // player at rim height for the entire crossing.
    expect(lowest_y).toBeCloseTo(layout.deck_top_y, 3);
    // They never drifted off the one-cell-wide deck either
    expect(harness.position()[2]).toBeGreaterThanOrEqual(layout.bridge_z_cell);
    expect(harness.position()[2]).toBeLessThanOrEqual(
      layout.bridge_z_cell + 1,
    );
  });

  test("beside the bridge the same walk drops the player into the trench, where the walls trap them", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    // Same approach, but offset north-south so no deck blocks are underfoot
    harness.teleport([
      bridgeApproach[0],
      bridgeApproach[1],
      layout.bridge_z_cell + 3.5,
    ]);

    // Keep pushing east until the player has settled on the trench floor and
    // the east wall has visibly stopped them (no eastward progress for a
    // stretch of ticks). Exiting as soon as that is proven keeps the run
    // short.
    let stuckTicks = 0;
    for (let tick = 0; tick < MAX_WALK_TICKS && stuckTicks < 20; tick++) {
      const xBefore = harness.position()[0];
      harness.runTick([walkEastInput(harness.uid, tick)]);
      const [xAfter, yAfter] = harness.position();
      const onFloor = Math.abs(yAfter - layout.floor_y) < 1e-3;
      stuckTicks = onFloor && xAfter - xBefore < 1e-6 ? stuckTicks + 1 : 0;
    }
    expect(stuckTicks).toBe(20);

    const [x, y] = harness.position();
    // They fell to the trench floor...
    expect(y).toBeCloseTo(layout.floor_y, 3);
    // ...and for all that walking never made it past the east wall (a four
    // level rise is far beyond the max step-up height)
    expect(x).toBeGreaterThan(layout.trench_min_x);
    expect(x).toBeLessThan(layout.trench_max_x);
  });

  test("breaking a deck block underfoot drops the player through the new gap", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    const deckCell = layout.bridge_cells[Math.floor(chunk_size / 2)]!;
    const standingOn: [number, number, number] = [
      deckCell[0] + 0.5,
      layout.deck_top_y,
      deckCell[2] + 0.5,
    ];
    harness.teleport(standingOn);
    expect(getWorldBlock(harness.state.blocks, deckCell)).toBeDefined();

    // Hold the button: the start input, then empty ticks until the stone
    // deck block gives way (bare-handed, from the hotbar's empty last slot)
    harness.runTick([
      {
        type: "startBreakingBlock",
        uid: harness.uid,
        position: [...deckCell],
        inventory_slot: 9,
        timestamp: Date.now(),
      },
    ]);
    const breakTicks = getBlockBreakTicks("STONE", null, server_config.tickrate);
    for (
      let tick = 0;
      getWorldBlock(harness.state.blocks, deckCell) && tick < breakTicks + 5;
      tick++
    ) {
      harness.runTick();
    }
    expect(getWorldBlock(harness.state.blocks, deckCell)).toBeUndefined();
    expect(harness.brokenEvents).toHaveLength(1);
    expect(harness.brokenEvents[0]!.position).toEqual([...deckCell]);
    expect(harness.brokenEvents[0]!.world).toBe(BRIDGE_TEST_WORLD_ID);

    // Standing still over the freshly opened gap: gravity does the rest
    let ticks = 0;
    while (
      harness.position()[1] > layout.floor_y + 1e-3 &&
      ticks < MAX_WALK_TICKS
    ) {
      harness.runTick();
      ticks++;
    }
    expect(harness.position()[1]).toBeCloseTo(layout.floor_y, 3);
  });
});
