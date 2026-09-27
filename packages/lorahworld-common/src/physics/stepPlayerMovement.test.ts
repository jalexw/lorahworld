import { describe, expect, it } from "bun:test";
import {
  sprintGatedInput,
  stepPlayerMovement,
  type IPlayerMovementStepState,
} from "./stepPlayerMovement";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "./PlayerMovementTuning";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
  fullSprintStamina,
} from "./SprintStamina";
import type { ClientControlsInput } from "@/ClientControlsInput";

const uid: string = crypto.randomUUID();
const STEPS_PER_SECOND: number = Math.round(1 / PHYSICS_FIXED_TIMESTEP);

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
    cameraYaw: Math.PI,
    ...overrides,
  };
}

function horizontalSpeed(state: IPlayerMovementStepState): number {
  return Math.hypot(state.velocity[0], state.velocity[2]);
}

function standing(maxStamina: number = SPRINT_STAMINA_BASE_MAX): IPlayerMovementStepState {
  return {
    position: [0, 0, 0],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(maxStamina),
  };
}

const sprintInput: ClientControlsInput = makeInput({
  moveForward: true,
  sprint: true,
});

describe("stepPlayerMovement", () => {
  it("sprints at the sprint speed while stamina lasts", () => {
    let state = standing();
    let sprinting = false;
    for (let step = 0; step < STEPS_PER_SECOND * 2; step++) {
      ({ sprinting, ...state } = stepPlayerMovement(sprintInput, state, {
        maxStamina: SPRINT_STAMINA_BASE_MAX,
      }));
    }
    expect(sprinting).toBe(true);
    expect(horizontalSpeed(state)).toBeCloseTo(WALK_SPEED * SPRINT_SPEED_MULTIPLIER, 4);
    expect(state.stamina.stamina).toBeCloseTo(
      SPRINT_STAMINA_BASE_MAX - SPRINT_STAMINA_DRAIN_PER_SECOND * 2,
      6,
    );
  });

  it("drops to a walk once the stamina runs out, however long sprint is held", () => {
    let state = standing();
    let sprinting = true;
    const sprintSeconds: number =
      SPRINT_STAMINA_BASE_MAX / SPRINT_STAMINA_DRAIN_PER_SECOND;
    for (let step = 0; step < STEPS_PER_SECOND * (sprintSeconds + 2); step++) {
      ({ sprinting, ...state } = stepPlayerMovement(sprintInput, state, {
        maxStamina: SPRINT_STAMINA_BASE_MAX,
      }));
    }
    expect(sprinting).toBe(false);
    expect(state.stamina.exhausted).toBe(true);
    expect(horizontalSpeed(state)).toBeCloseTo(WALK_SPEED, 4);
  });

  it("walking refills stamina", () => {
    let state: IPlayerMovementStepState = {
      ...standing(),
      stamina: { stamina: 10, exhausted: false },
    };
    for (let step = 0; step < STEPS_PER_SECOND; step++) {
      state = stepPlayerMovement(makeInput({ moveForward: true }), state, {
        maxStamina: SPRINT_STAMINA_BASE_MAX,
      });
    }
    expect(state.stamina.stamina).toBeGreaterThan(10);
  });

  it("a bigger pool (a higher Stamina stat) sprints for longer", () => {
    // Steps of held sprint before the player first drops to a walk
    const run = (maxStamina: number): number => {
      let state = standing(maxStamina);
      for (let step = 0; step < STEPS_PER_SECOND * 60; step++) {
        const result = stepPlayerMovement(sprintInput, state, { maxStamina });
        if (!result.sprinting) return step;
        state = result;
      }
      throw new Error("the sprint never ran out");
    };
    expect(run(SPRINT_STAMINA_BASE_MAX * 2)).toBeGreaterThan(
      run(SPRINT_STAMINA_BASE_MAX) * 1.9,
    );
  });
});

describe("sprintGatedInput", () => {
  it("lets go of sprint only when it cannot be paid for", () => {
    expect(sprintGatedInput(sprintInput, true)).toBe(sprintInput);
    const gated = sprintGatedInput(sprintInput, false);
    expect(gated?.sprint).toBe(false);
    expect(gated?.moveForward).toBe(true);
    // The held input is never mutated
    expect(sprintInput.sprint).toBe(true);
  });

  it("passes through inputs that do not sprint", () => {
    const walk = makeInput({ moveForward: true });
    expect(sprintGatedInput(walk, false)).toBe(walk);
    expect(sprintGatedInput(null, false)).toBeNull();
  });
});
