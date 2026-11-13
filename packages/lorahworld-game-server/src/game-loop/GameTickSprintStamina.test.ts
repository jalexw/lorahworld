import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import type { PlayerMovementEvent } from "@lorahworld/common/player";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import {
  SPRINT_SPEED_MULTIPLIER,
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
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

function spawnOnFlatWorld(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(FlatTestWorld.world_id),
    config: server_config,
    logger,
  });
  builder.joinGame({
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "sprint-tester",
      appearance: DefaultCharacterAppearance,
    },
  });
  builder.spawnPlayerImmediate(uid);
  const state = builder.exportState();
  state.player_positions[uid]!.position = [0, 0, 0];
  return state;
}

function sprintInput(uid: string, sequence: number): ClientControlsInput {
  return {
    type: "input",
    uid,
    socket_id: "sock",
    sequence,
    timestamp: Date.now(),
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: true,
    cameraYaw: Math.PI,
  };
}

describe("Game tick sprint stamina", () => {
  test("playerMoved announces the stamina, and the sprint ends when it runs out", () => {
    const uid = crypto.randomUUID();
    let state = spawnOnFlatWorld(uid);
    const sprintSeconds: number =
      SPRINT_STAMINA_BASE_MAX / SPRINT_STAMINA_DRAIN_PER_SECOND;
    const moves: PlayerMovementEvent[] = [];
    for (let i = 0; i < server_config.tickrate * (sprintSeconds + 1); i++) {
      state = gameTick({
        state,
        // One input per tick; the server holds it for any extra sub-step
        inputs: [sprintInput(uid, i)],
        server_config,
        world_id: FlatTestWorld.world_id,
        terrain_generator: FlatTestWorld.terrain_generator.id,
        world_time_epoch_ms: Date.now(),
        broadcaster: createNoOpGameTickStateBroadcaster({
          playerMoved: (e) => {
            if (e.uid === uid) moves.push(e);
          },
        }),
        logger,
      }).state;
    }

    const first = moves[0]!;
    expect(first.max_stamina).toBe(SPRINT_STAMINA_BASE_MAX);
    expect(first.sprinting).toBe(true);
    expect(first.stamina).toBeLessThan(SPRINT_STAMINA_BASE_MAX);

    // A second in, still sprinting at full speed on a draining pool
    const oneSecondIn = moves[server_config.tickrate]!;
    expect(oneSecondIn.sprinting).toBe(true);
    expect(oneSecondIn.stamina!).toBeLessThan(first.stamina!);
    expect(Math.hypot(oneSecondIn.velocity[0], oneSecondIn.velocity[2])).toBeCloseTo(
      WALK_SPEED * SPRINT_SPEED_MULTIPLIER,
      3,
    );

    // Held on past the pool: exhausted, walking
    const last = moves[moves.length - 1]!;
    expect(last.sprinting).toBe(false);
    expect(last.stamina_exhausted).toBe(true);
    expect(Math.hypot(last.velocity[0], last.velocity[2])).toBeCloseTo(WALK_SPEED, 3);
  });
});
