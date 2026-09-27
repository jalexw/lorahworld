import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { createDefaultGameState } from "./createDefaultGameState";
import { isValidGameState } from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { DefaultCharacterAppearance } from "@/player";
import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
  MAX_MOVEMENT_FRICTION,
} from "@/physics/MovementFriction";
import { WALK_SPEED } from "@/physics/PlayerMovementTuning";

const config = MockServerConfig;
const uid = crypto.randomUUID();

function makeInput(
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
    sprint: false,
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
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
    name: "friction-tester",
    appearance: DefaultCharacterAppearance,
  },
};

/**
 * Spawn a player into a world with the given friction, run them at full tilt
 * for `ticks` server ticks (optionally with a per-player friction multiplier)
 * and return their horizontal speed.
 */
function runSpeed(opts: {
  ground_friction?: number;
  air_friction?: number;
  friction_multiplier?: number;
  input?: ClientControlsInput;
  ticks?: number;
  /** Ticks to keep simulating with no movement input after the run. */
  coast_ticks?: number;
}): number {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState("example", {
      ground_friction: opts.ground_friction,
      air_friction: opts.air_friction,
    }),
    config,
    logger,
  });
  builder.joinGame(joinRequest);
  builder.spawnPlayerImmediate(uid);
  let state: ILorahworldServerGameState = builder.exportState();
  if (opts.friction_multiplier !== undefined) {
    state.player_states[uid]!.friction_multiplier = opts.friction_multiplier;
  }
  const input: ClientControlsInput = opts.input ?? makeInput();
  const ticks: number = opts.ticks ?? config.tickrate * 3;
  const coastTicks: number = opts.coast_ticks ?? 0;
  const coasting: ClientControlsInput = makeInput({ moveForward: false });
  for (let tick = 0; tick < ticks + coastTicks; tick++) {
    const tickBuilder = LorahworldServerGameStateBuilder.fromGameState({
      state,
      config,
      logger,
    });
    tickBuilder.setLatestPlayerInputs(
      new Map([[uid, tick < ticks ? input : coasting]]),
    );
    tickBuilder.updatePlayerPositions();
    state = {
      ...tickBuilder.exportState(),
      server_tick: state.server_tick + 1,
    };
  }
  const movement = state.player_positions[uid];
  expect(movement).toBeDefined();
  return Math.hypot(movement!.velocity[0], movement!.velocity[2]);
}

describe("world movement friction in the game state", () => {
  test("a default game state carries the shipped friction and validates", () => {
    const state = createDefaultGameState("example");
    expect(state.ground_friction).toBe(DEFAULT_GROUND_FRICTION);
    expect(state.air_friction).toBe(DEFAULT_AIR_FRICTION);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a game state starts from the world's own friction when given", () => {
    const state = createDefaultGameState("example", {
      ground_friction: 9,
      air_friction: 3,
    });
    expect(state.ground_friction).toBe(9);
    expect(state.air_friction).toBe(3);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a game state with an invalid friction is rejected", () => {
    expect(
      isValidGameState({ ...createDefaultGameState("example"), ground_friction: -1 }),
    ).toBeFalse();
    expect(
      isValidGameState({
        ...createDefaultGameState("example"),
        air_friction: MAX_MOVEMENT_FRICTION + 1,
      }),
    ).toBeFalse();
  });

  test("the server simulates players with the world's ground friction", () => {
    // Friction is footing, not a speed limit: every world settles its
    // walkers at WALK_SPEED, stickier worlds just get there sooner
    const normal = runSpeed({});
    const sticky = runSpeed({ ground_friction: DEFAULT_GROUND_FRICTION * 3 });
    const slippery = runSpeed({ ground_friction: DEFAULT_GROUND_FRICTION / 3 });
    expect(normal).toBeCloseTo(WALK_SPEED, 3);
    expect(sticky).toBeCloseTo(WALK_SPEED, 3);
    expect(slippery).toBeCloseTo(WALK_SPEED, 2);

    const earlyNormal = runSpeed({ ticks: 2 });
    const earlySticky = runSpeed({ ground_friction: DEFAULT_GROUND_FRICTION * 3, ticks: 2 });
    const earlySlippery = runSpeed({ ground_friction: DEFAULT_GROUND_FRICTION / 3, ticks: 2 });
    expect(earlySticky).toBeGreaterThan(earlyNormal);
    expect(earlyNormal).toBeGreaterThan(earlySlippery);
  });

  test("a player's friction_multiplier scales the world's friction for them alone", () => {
    const normal = runSpeed({});
    // Half the friction has the same effect as halving the world's setting
    expect(runSpeed({ friction_multiplier: 0.5 })).toBeCloseTo(
      runSpeed({ ground_friction: DEFAULT_GROUND_FRICTION / 2 }),
      10,
    );
    // Frictionless: the player keeps accelerating well past the usual cap
    expect(runSpeed({ friction_multiplier: 0 })).toBeGreaterThan(normal * 2);
  });

  test("a frictionless player coasts without slowing when they stop pushing", () => {
    const coast = (friction_multiplier: number): number =>
      runSpeed({ friction_multiplier, coast_ticks: config.tickrate * 2 });
    // Under the world's friction the player comes to rest within a second;
    // frictionless they keep every bit of the speed they built up
    expect(coast(1)).toBe(0);
    expect(coast(0)).toBeCloseTo(runSpeed({ friction_multiplier: 0 }), 10);
    expect(coast(0)).toBeGreaterThan(0);
  });
});
