import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { updatePlayerPosition, PHYSICS_FIXED_TIMESTEP } from "@/Physics";
import { createTerrainHeightSampler } from "@/Terrain/TerrainGeometry";
import { DefaultCharacterAppearance } from "@/player";

const config = MockServerConfig;
const uid = crypto.randomUUID();

function makeInput(
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
    cameraYaw: Math.PI, // legacy world-axis heading
    ...overrides,
  };
}

const joinRequest: WorldJoinRequest = {
  type: "join",
  uid,
  character: {
    character_id: crypto.randomUUID(),
    owner_uid: uid,
    name: "substep-tester",
    appearance: DefaultCharacterAppearance,
  },
};

describe("server physics sub-stepping", () => {
  test("one second of server ticks matches one second of fixed physics steps", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    });
    builder.joinGame(joinRequest);
    builder.spawnPlayerImmediate(uid);
    let state: ILorahworldServerGameState = builder.exportState();

    const spawn = state.player_positions[uid];
    expect(spawn).toBeDefined();
    const startPosition: [number, number, number] = [...spawn!.position];
    const input = makeInput({ moveRight: true });

    // Simulate one real second of server ticks (config.tickrate of them)
    for (let tick = 0; tick < config.tickrate; tick++) {
      const tickBuilder = LorahworldServerGameStateBuilder.fromGameState({
        state,
        config,
        logger,
      });
      tickBuilder.setLatestPlayerInputs(new Map([[uid, input]]));
      tickBuilder.updatePlayerPositions();
      state = {
        ...tickBuilder.exportState(),
        server_tick: state.server_tick + 1,
      };
    }
    const serverResult = state.player_positions[uid];
    expect(serverResult).toBeDefined();

    // Reference: one real second of fixed 1/60s steps over the same terrain
    const sampler = createTerrainHeightSampler(
      Object.values(state.terrain.terrains),
      config.chunk_size,
    );
    let referencePosition: [number, number, number] = [...startPosition];
    let referenceVelocity: [number, number, number] = [0, 0, 0];
    const stepsPerSecond = Math.round(1 / PHYSICS_FIXED_TIMESTEP);
    for (let step = 0; step < stepsPerSecond; step++) {
      [referencePosition, referenceVelocity] = updatePlayerPosition(
        input,
        referencePosition,
        referenceVelocity,
        sampler,
      );
    }

    expect(serverResult!.position[0]).toBeCloseTo(referencePosition[0], 6);
    expect(serverResult!.position[1]).toBeCloseTo(referencePosition[1], 6);
    expect(serverResult!.position[2]).toBeCloseTo(referencePosition[2], 6);
    expect(serverResult!.velocity[0]).toBeCloseTo(referenceVelocity[0], 6);
    expect(serverResult!.velocity[2]).toBeCloseTo(referenceVelocity[2], 6);
  });

  test("sub-step counts stay deterministic per tick", () => {
    // 40 ticks/s over a 1/60s fixed step alternates 1 and 2 sub-steps in a
    // repeating cadence that always sums back to 60 steps per 40 ticks.
    const substepsPerTick = 1 / (config.tickrate * PHYSICS_FIXED_TIMESTEP);
    let total = 0;
    for (let tick = 0; tick < config.tickrate; tick++) {
      const substeps =
        Math.round((tick + 1) * substepsPerTick) -
        Math.round(tick * substepsPerTick);
      expect(substeps).toBeGreaterThanOrEqual(Math.floor(substepsPerTick));
      expect(substeps).toBeLessThanOrEqual(Math.ceil(substepsPerTick));
      total += substeps;
    }
    expect(total).toBe(Math.round(1 / PHYSICS_FIXED_TIMESTEP));
  });
});
