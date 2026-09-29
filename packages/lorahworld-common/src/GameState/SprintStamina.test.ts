import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ClientControlsInput } from "@/ClientControlsInput";
import {
  PhysicsEngine,
  PHYSICS_FIXED_TIMESTEP,
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
} from "@/Physics";
import { PLAYER_STAT_BASE_VALUE } from "@/PlayerStats";
import { createWorldCollision } from "@/Blocks/block-collision";
import { DefaultCharacterAppearance } from "@/player";
import { snapshotPlayerStamina } from "./simulation/player-stamina";

const config = MockServerConfig;
const uid = crypto.randomUUID();

function makeInput(
  sequence: number,
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: true,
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
    name: "stamina-tester",
    appearance: DefaultCharacterAppearance,
  },
};

function spawn(): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  builder.joinGame(joinRequest);
  builder.spawnPlayerImmediate(uid);
  return builder.exportState();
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

/** Hold sprint for `seconds` of server ticks. */
function holdSprint(
  state: ILorahworldServerGameState,
  seconds: number,
): ILorahworldServerGameState {
  const sprint: ClientControlsInput = makeInput(0);
  for (let n = 0; n < config.tickrate * seconds; n++) {
    state = tick(state, n === 0 ? [sprint] : []);
  }
  return state;
}

const SPRINT_SECONDS: number =
  SPRINT_STAMINA_BASE_MAX / SPRINT_STAMINA_DRAIN_PER_SECOND;

describe("server sprint stamina", () => {
  test("a fresh spawn has a full pool", () => {
    expect(snapshotPlayerStamina(spawn(), uid)).toEqual({
      stamina: SPRINT_STAMINA_BASE_MAX,
      max_stamina: SPRINT_STAMINA_BASE_MAX,
      stamina_exhausted: false,
    });
  });

  test("sprinting spends stamina", () => {
    const state = holdSprint(spawn(), 2);
    const movement = state.player_positions[uid]!;
    expect(movement.sprinting).toBe(true);
    expect(movement.stamina).toBeCloseTo(
      SPRINT_STAMINA_BASE_MAX - SPRINT_STAMINA_DRAIN_PER_SECOND * 2,
      6,
    );
  });

  test("sprinting is not unlimited: the server stops it once stamina runs out", () => {
    const state = holdSprint(spawn(), SPRINT_SECONDS + 1);
    const movement = state.player_positions[uid]!;
    expect(movement.sprinting).toBe(false);
    expect(movement.stamina_exhausted).toBe(true);
    expect(snapshotPlayerStamina(state, uid).stamina).toBeLessThan(
      SPRINT_STAMINA_BASE_MAX / 4,
    );
  });

  test("walking refills stamina", () => {
    let state = holdSprint(spawn(), 3);
    const spent: number = state.player_positions[uid]!.stamina!;
    const walk: ClientControlsInput = makeInput(1, { sprint: false });
    for (let n = 0; n < config.tickrate; n++) {
      state = tick(state, n === 0 ? [walk] : []);
    }
    expect(state.player_positions[uid]!.sprinting).toBe(false);
    expect(state.player_positions[uid]!.stamina!).toBeGreaterThan(spent);
  });

  test("the Stamina stat scales the pool, so a trained player sprints longer", () => {
    let state = spawn();
    state.player_stats[uid]!.stamina = PLAYER_STAT_BASE_VALUE * 2;
    expect(snapshotPlayerStamina(state, uid)).toEqual({
      stamina: SPRINT_STAMINA_BASE_MAX * 2,
      max_stamina: SPRINT_STAMINA_BASE_MAX * 2,
      stamina_exhausted: false,
    });
    // Still sprinting after an untrained player would have run dry
    state = holdSprint(state, SPRINT_SECONDS + 1);
    expect(state.player_positions[uid]!.sprinting).toBe(true);
  });

  test("the client predicts the step the sprint runs out on exactly", () => {
    let state: ILorahworldServerGameState = spawn();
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
    client.addPlayer(uid, [...state.player_positions[uid]!.position], [0, 0, 0]);
    client.setPlayerMaxStamina(uid, snapshotPlayerStamina(state, uid).max_stamina);

    let emitted = 0;
    const predicted = new Map<
      number,
      { position: [number, number, number]; stamina: number; sprinting: boolean }
    >();
    const emit = (): ClientControlsInput => {
      const input = makeInput(emitted++, { jump: emitted % 50 === 0 });
      client.bufferInput(uid, input);
      client.step(PHYSICS_FIXED_TIMESTEP);
      predicted.set(input.sequence, {
        position: client.getPosition(uid),
        stamina: client.getPlayerStamina(uid).stamina,
        sprinting: client.isPlayerSprinting(uid),
      });
      return input;
    };
    const substepsPerTick: number = 1 / (config.tickrate * PHYSICS_FIXED_TIMESTEP);
    const substepsAt = (at: number): number =>
      Math.round((at + 1) * substepsPerTick) - Math.round(at * substepsPerTick);

    let sawSprintEnd = false;
    const prime: ClientControlsInput[] = [emit(), emit()];
    for (let round = 0; round < config.tickrate * (SPRINT_SECONDS + 2); round++) {
      const arrivals: ClientControlsInput[] = round === 0 ? prime : [];
      for (let n = 0; n < substepsAt(state.server_tick); n++) {
        arrivals.push(emit());
      }
      state = tick(state, arrivals);
      const movement = state.player_positions[uid]!;
      const expected = predicted.get(movement.last_input_sequence!)!;
      expect(movement.stamina!).toBeCloseTo(expected.stamina, 9);
      expect(movement.sprinting!).toBe(expected.sprinting);
      expect(movement.position[0]).toBeCloseTo(expected.position[0], 9);
      expect(movement.position[2]).toBeCloseTo(expected.position[2], 9);
      if (!movement.sprinting) sawSprintEnd = true;
    }
    expect(sawSprintEnd).toBe(true);
  });
});
