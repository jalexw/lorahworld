import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  WorldJoinRequest,
  WorldTimeSyncEvent,
} from "@lorahworld/common/SocketEvents";
import type { PlayerStateUpdatedEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
  WALK_SPEED,
} from "@lorahworld/common/physics";
import { FlatTestWorld } from "@lorahworld/common/TestWorlds";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "friction-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

function stateWithSpawnedPlayer(
  uid: string,
  world: { ground_friction?: number; air_friction?: number } = {},
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID, world),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  return builder.exportState();
}

describe("Game tick world movement friction", () => {
  test("timeSync announces the world's friction from the game state", () => {
    const timeSyncs: WorldTimeSyncEvent[] = [];
    const result = gameTick({
      state: createDefaultGameState(DEFAULT_WORLD_ID, {
        ground_friction: 9,
        air_friction: 3.5,
      }),
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        timeSync: (e) => timeSyncs.push(e),
      }),
      logger,
    });

    expect(isValidGameState(result.state)).toBeTrue();
    expect(timeSyncs).toHaveLength(1);
    expect(timeSyncs[0]!.ground_friction).toBe(9);
    expect(timeSyncs[0]!.air_friction).toBe(3.5);
  });

  test("a world created without settings announces the shipped defaults", () => {
    const timeSyncs: WorldTimeSyncEvent[] = [];
    gameTick({
      state: createDefaultGameState(DEFAULT_WORLD_ID),
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster({
        timeSync: (e) => timeSyncs.push(e),
      }),
      logger,
    });
    expect(timeSyncs[0]!.ground_friction).toBe(DEFAULT_GROUND_FRICTION);
    expect(timeSyncs[0]!.air_friction).toBe(DEFAULT_AIR_FRICTION);
  });

  test("playerStateUpdated carries a neutral friction multiplier by default and the player's own once set", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayer(uid);

    const tick = (
      input: ILorahworldServerGameState,
    ): PlayerStateUpdatedEvent[] => {
      const events: PlayerStateUpdatedEvent[] = [];
      gameTick({
        state: input,
        inputs: [],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster: createNoOpGameTickStateBroadcaster({
          playerStateUpdated: (e) => events.push(e),
        }),
        logger,
      });
      return events.filter((e) => e.uid === uid);
    };

    const neutral = tick(state);
    expect(neutral).toHaveLength(1);
    expect(neutral[0]!.friction_multiplier).toBe(1);

    // What a frictionless spell would do to the player's state
    state.player_states[uid]!.friction_multiplier = 0;
    const frictionless = tick(state);
    expect(frictionless).toHaveLength(1);
    expect(frictionless[0]!.friction_multiplier).toBe(0);
  });

  test("the world's ground friction changes how quickly a running player gets up to speed", () => {
    // Run on the endless flat test world from a fixed spot: the default
    // world's random spawn can put a runner straight into a tree or bush
    const runFor = (
      ground_friction: number,
      ticks: number = server_config.tickrate * 3,
    ): number => {
      const uid = crypto.randomUUID();
      const builder = LorahworldServerGameStateBuilder.fromGameState({
        state: createDefaultGameState(FlatTestWorld.world_id, { ground_friction }),
        config: server_config,
        logger,
      });
      builder.joinGame(joinRequestFor(uid));
      builder.spawnPlayerImmediate(uid);
      let state = builder.exportState();
      state.player_positions[uid]!.position = [0, 0, 0];
      for (let i = 0; i < ticks; i++) {
        state = gameTick({
          state,
          inputs: [
            {
              type: "input",
              uid,
              socket_id: "sock",
              sequence: i,
              timestamp: Date.now(),
              moveForward: true,
              moveBackward: false,
              moveLeft: false,
              moveRight: false,
              jump: false,
              crouch: false,
              sprint: false,
              cameraYaw: Math.PI,
            },
          ],
          server_config,
          world_id: FlatTestWorld.world_id,
          terrain_generator: FlatTestWorld.terrain_generator.id,
          world_time_epoch_ms: Date.now(),
          broadcaster: createNoOpGameTickStateBroadcaster(),
          logger,
        }).state;
      }
      const [vx, , vz] = state.player_positions[uid]!.velocity;
      return Math.hypot(vx, vz);
    };
    // Friction is footing, not a speed limit: both settle at the walking
    // speed, the stickier world just reaches it sooner
    expect(runFor(DEFAULT_GROUND_FRICTION * 4)).toBeCloseTo(WALK_SPEED, 3);
    expect(runFor(DEFAULT_GROUND_FRICTION)).toBeCloseTo(WALK_SPEED, 3);
    expect(runFor(DEFAULT_GROUND_FRICTION * 4, 2)).toBeGreaterThan(
      runFor(DEFAULT_GROUND_FRICTION, 2),
    );
  });
});
