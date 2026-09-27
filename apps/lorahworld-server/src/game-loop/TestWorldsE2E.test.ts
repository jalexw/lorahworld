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
import gameTick from "./game-tick";
import ServerConfigLoader from "@/utils/config";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { TGameTickInput } from "./TGameTickEvaluator";
import type { AnnounceBlockBrokenEvent } from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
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
  type ITestWorldDefinition,
} from "@lorahworld/common/TestWorlds";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

const server_config = ServerConfigLoader.load();
const chunk_size = server_config.chunk_size;
const layout = bridgeTestWorldLayout(chunk_size);

const silentLogger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: console.error,
};

interface ITestWorldHarness {
  state: ILorahworldServerGameState;
  uid: string;
  brokenEvents: AnnounceBlockBrokenEvent[];
  runTick: (inputs?: readonly TGameTickInput[]) => void;
  /** Run ticks until the player has spawned with a position. */
  spawn: () => void;
  /** Move the spawned player to an exact spot (like an admin teleport). */
  teleport: (position: [number, number, number]) => void;
  position: () => readonly [number, number, number];
}

/** Boot an in-process game loop serving the given test world. */
function makeTestWorldHarness(world: ITestWorldDefinition): ITestWorldHarness {
  const uid = crypto.randomUUID();
  const brokenEvents: AnnounceBlockBrokenEvent[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    blockBroken: (event) => brokenEvents.push(event),
  });
  const joinRequest: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `e2e-${uid.slice(0, 8)}`,
      appearance: DefaultCharacterAppearance,
    },
  };

  const harness: ITestWorldHarness = {
    // Seeded with the test world's mob spawning setting, exactly as the
    // world worker seeds it from the worlds row on boot.
    state: structuredClone(
      createDefaultGameState(world.world_id, {
        mob_spawning: world.mob_spawning,
        mob_despawning: world.mob_despawning,
        ground_friction: world.movement_friction.ground_friction,
        air_friction: world.movement_friction.air_friction,
      }),
    ),
    uid,
    brokenEvents,
    runTick: (inputs = []) => {
      const result = gameTick({
        state: harness.state,
        inputs,
        server_config,
        world_id: world.world_id,
        world_time_epoch_ms: Date.now(),
        // The world's stored generator, exactly as the world worker passes it
        terrain_generator: world.terrain_generator.id,
        broadcaster,
        logger: silentLogger,
      });
      harness.state = result.state;
    },
    spawn: () => {
      harness.runTick([joinRequest]);
      let ticks = 0;
      while (
        !harness.state.player_positions[uid] &&
        ticks < 5 * server_config.respawn_time
      ) {
        harness.runTick();
        ticks++;
      }
      expect(harness.state.player_positions[uid]).toBeDefined();
    },
    teleport: (position) => {
      const movement = harness.state.player_positions[uid];
      expect(movement).toBeDefined();
      movement!.position = [...position];
      movement!.velocity = [0, 0, 0];
      // Run one input-less tick so chunk streaming catches up with the move
      harness.runTick();
    },
    position: () => harness.state.player_positions[uid]!.position,
  };
  return harness;
}

/** A held "walk east" input (camera at the legacy heading, strafing right). */
function walkEastInput(uid: string, sequence: number): ClientControlsInput {
  return {
    type: "input",
    uid,
    socket_id: "e2e-socket",
    sequence,
    timestamp: Date.now() + sequence,
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: true,
    jump: false,
    crouch: false,
    sprint: false,
    cameraYaw: Math.PI, // forward = -z, so "right" walks east (+x)
  };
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

  test("the bridge world is peaceful: no mobs ever spawn near the player", () => {
    const harness = makeTestWorldHarness(BridgeTestWorld);
    harness.spawn();
    expect(harness.state.mob_spawning).toBe("peaceful");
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
