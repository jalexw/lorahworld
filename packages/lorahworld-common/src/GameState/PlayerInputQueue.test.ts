import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { PhysicsEngine, PHYSICS_FIXED_TIMESTEP } from "@/Physics";
import { createWorldCollision } from "@/Blocks/block-collision";
import { DefaultCharacterAppearance } from "@/player";
import { PLAYER_INPUT_QUEUE_CAPACITY } from "./simulation/player-input-queue";

const config = MockServerConfig;
const uid = crypto.randomUUID();

function makeInput(
  sequence: number,
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: true,
    jump: false,
    crouch: false,
    sprint: false,
    timestamp: sequence,
    uid,
    socket_id: "sock1",
    sequence,
    cameraYaw: Math.PI,
    ...overrides,
  };
}

const joinRequest: WorldJoinRequest = {
  type: "join",
  uid,
  character: {
    character_id: crypto.randomUUID(),
    owner_uid: uid,
    name: "queue-tester",
    appearance: DefaultCharacterAppearance,
  },
};

/** A spawned player in the default world, with the client-side twin. */
function spawn(): {
  state: ILorahworldServerGameState;
  client: PhysicsEngine;
} {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  builder.joinGame(joinRequest);
  builder.spawnPlayerImmediate(uid);
  const state: ILorahworldServerGameState = builder.exportState();
  const spawnPosition = state.player_positions[uid]!.position;
  const client = new PhysicsEngine();
  client.setWorldCollision(
    createWorldCollision(
      Object.values(state.terrain.terrains),
      state.blocks,
      config.chunk_size,
    ),
  );
  client.setMovementFriction({
    ground_friction: state.ground_friction,
    air_friction: state.air_friction,
  });
  client.addPlayer(uid, [...spawnPosition], [0, 0, 0]);
  return { state, client };
}

/** Run one server tick with the given inputs arriving during it. */
function tick(
  state: ILorahworldServerGameState,
  arrivals: readonly ClientControlsInput[],
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config,
    logger,
  });
  builder.queuePlayerInputs(new Map([[uid, arrivals]]));
  builder.updatePlayerPositions();
  return { ...builder.exportState(), server_tick: state.server_tick + 1 };
}

describe("server player input queue", () => {
  test("consumes one queued input per fixed sub-step and acknowledges it", () => {
    let { state } = spawn();
    // Tick 0 runs two sub-steps (40 Hz over 1/60 s alternates 2, 1, 2, 1…)
    state = tick(state, [makeInput(0), makeInput(1), makeInput(2)]);
    expect(state.player_positions[uid]!.last_input_sequence).toBe(1);
    expect(state.pending_player_inputs![uid]!.map((i) => i.sequence)).toEqual([2]);
    // Tick 1 runs one sub-step: the leftover input
    state = tick(state, []);
    expect(state.player_positions[uid]!.last_input_sequence).toBe(2);
    expect(state.pending_player_inputs![uid]).toBeUndefined();
  });

  test("holds the last input, without acknowledging further, when starved", () => {
    let { state } = spawn();
    state = tick(state, [makeInput(0)]);
    const afterInput = state.player_positions[uid]!.position[0];
    state = tick(state, []);
    // Kept moving on the held input...
    expect(state.player_positions[uid]!.position[0]).toBeGreaterThan(afterInput);
    // ...but the acknowledgement stays at what actually arrived
    expect(state.player_positions[uid]!.last_input_sequence).toBe(0);
    expect(state.latest_player_inputs![uid]!.sequence).toBe(0);
  });

  test("the acknowledged state is exactly the client's prediction for that sequence", () => {
    // Inputs arrive in a jittery cadence (a tick short, the next long) that
    // the queue absorbs without ever running dry, so every acknowledgement
    // matches what the client predicted step-for-step and reconciliation
    // finds nothing to correct
    const spawned = spawn();
    const client: PhysicsEngine = spawned.client;
    let state: ILorahworldServerGameState = spawned.state;
    let emitted = 0;
    const predictedBySequence = new Map<number, [number, number, number]>();
    const emit = (): ClientControlsInput => {
      const input = makeInput(emitted, {
        jump: emitted % 25 === 0,
        moveForward: emitted % 40 > 20,
      });
      emitted++;
      client.bufferInput(uid, input);
      client.step(PHYSICS_FIXED_TIMESTEP);
      predictedBySequence.set(input.sequence, client.getPosition(uid));
      return input;
    };
    const substepsPerTick: number = 1 / (config.tickrate * PHYSICS_FIXED_TIMESTEP);
    const substepsAt = (tick: number): number =>
      Math.round((tick + 1) * substepsPerTick) - Math.round(tick * substepsPerTick);
    // Two inputs in hand before the first tick, then each tick brings the
    // steps it will run plus a jitter that never dips below that buffer
    const jitter: readonly number[] = [-1, 1, -2, 2, 0, -1, 0, 1];
    const prime: ClientControlsInput[] = [emit(), emit()];
    for (let round = 0; round < 80; round++) {
      const arrivals: ClientControlsInput[] = round === 0 ? prime : [];
      const count: number = substepsAt(state.server_tick) + jitter[round % jitter.length]!;
      for (let n = 0; n < count; n++) {
        arrivals.push(emit());
      }
      state = tick(state, arrivals);
      const acked = state.player_positions[uid]!.last_input_sequence!;
      const predicted = predictedBySequence.get(acked)!;
      const serverPosition = state.player_positions[uid]!.position;
      expect(serverPosition[0]).toBeCloseTo(predicted[0], 9);
      expect(serverPosition[1]).toBeCloseTo(predicted[1], 9);
      expect(serverPosition[2]).toBeCloseTo(predicted[2], 9);
    }
    expect(state.player_positions[uid]!.last_input_sequence).toBeGreaterThan(100);
  });

  test("trims a late burst to the queue's capacity from the front", () => {
    let { state } = spawn();
    const burst: ClientControlsInput[] = [];
    for (let sequence = 0; sequence < PLAYER_INPUT_QUEUE_CAPACITY + 4; sequence++) {
      burst.push(makeInput(sequence));
    }
    state = tick(state, burst);
    // Two sub-steps ran the two oldest of the kept inputs
    const kept = PLAYER_INPUT_QUEUE_CAPACITY + 4 - PLAYER_INPUT_QUEUE_CAPACITY;
    expect(state.player_positions[uid]!.last_input_sequence).toBe(kept + 1);
    expect(state.pending_player_inputs![uid]).toHaveLength(PLAYER_INPUT_QUEUE_CAPACITY - 2);
  });

  test("never runs more steps than time allows however fast inputs arrive", () => {
    // A client flooding 10 inputs per tick still moves one step per sub-step
    let honest = spawn().state;
    let flooding = structuredClone(honest);
    let sequence = 0;
    for (let round = 0; round < 40; round++) {
      honest = tick(honest, [makeInput(round)]);
      const flood: ClientControlsInput[] = [];
      for (let n = 0; n < 10; n++) {
        flood.push(makeInput(sequence++));
      }
      flooding = tick(flooding, flood);
    }
    expect(flooding.player_positions[uid]!.position[0]).toBeCloseTo(
      honest.player_positions[uid]!.position[0],
      6,
    );
  });

  test("clearing a player's inputs empties their queue too", () => {
    const { state } = spawn();
    const builder = LorahworldServerGameStateBuilder.fromGameState({
      state,
      config,
      logger,
    });
    builder.queuePlayerInputs(new Map([[uid, [makeInput(0), makeInput(1)]]]));
    builder.clearPlayerInputs(uid);
    expect(builder.exportState().pending_player_inputs?.[uid]).toBeUndefined();
  });
});
