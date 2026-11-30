// test-world-harness.ts
//
// An in-process game loop serving one of the hardcoded test worlds (see
// @lorahworld/common/TestWorlds) to a single player: real join, real spawn
// scheduling, real chunk streaming with the test world's fixture generator,
// real movement inputs through the real physics. The e2e gameplay suites
// drive it tick by tick.

import { expect } from "bun:test";
import gameTick from "@/game-loop/game-tick";
import ServerConfigLoader from "@/tests/test-config";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { TGameTickInput } from "@/game-loop/TGameTickEvaluator";
import type { AnnounceBlockBrokenEvent } from "@lorahworld/common/SocketEvents";
import {
  DefaultCharacterAppearance,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import type { ITestWorldDefinition } from "@lorahworld/common/TestWorlds";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { IGameTickStateBroadcaster } from "@/game-loop/IGameTickStateBroadcaster";

export const server_config = ServerConfigLoader.load();

const silentLogger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: console.error,
};

export interface ITestWorldHarness {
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
export function makeTestWorldHarness(
  world: ITestWorldDefinition,
  opts: {
    appearance?: PlayerAppearanceDefinition;
    /** Broadcasts a test listens to (the rest go nowhere). */
    listeners?: Partial<IGameTickStateBroadcaster>;
  } = {},
): ITestWorldHarness {
  const uid = crypto.randomUUID();
  const brokenEvents: AnnounceBlockBrokenEvent[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    ...opts.listeners,
    blockBroken: (event) => {
      brokenEvents.push(event);
      opts.listeners?.blockBroken?.(event);
    },
  });
  const joinRequest: WorldJoinRequest = {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `e2e-${uid.slice(0, 8)}`,
      appearance: opts.appearance ?? DefaultCharacterAppearance,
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

/**
 * A held movement input, by default walking east (the legacy camera
 * heading, strafing right).
 */
export function heldInput(
  uid: string,
  sequence: number,
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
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
    ...overrides,
  };
}
