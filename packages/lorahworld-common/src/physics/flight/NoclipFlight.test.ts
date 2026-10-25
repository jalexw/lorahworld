import { describe, expect, it } from "bun:test";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import { PhysicsEngine } from "../PhysicsEngine";
import { PHYSICS_FIXED_TIMESTEP } from "../PhysicsTimestep";
import { fullSprintStamina } from "../SprintStamina";
import { stepPlayerMovement, type IPlayerMovementStepState } from "../stepPlayerMovement";
import type { TVector3 } from "../PredictionSmoothing";
import {
  NOCLIP_FLIGHT_MAX_Y,
  NOCLIP_FLIGHT_SPEED,
  NOCLIP_FLIGHT_SPRINT_MULTIPLIER,
  stepNoclipFlight,
} from "./noclip-flight";

const UID = "11111111-1111-4111-8111-111111111111";
const MAX_STAMINA = 10;

/** Facing +z (the character model's yaw convention: forward = (sin, 0, cos)). */
function input(held: Partial<ClientControlsInput> = {}, sequence: number = 0): ClientControlsInput {
  return {
    type: "input",
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    cameraYaw: 0,
    sequence,
    timestamp: sequence,
    uid: UID,
    socket_id: "socket",
    ...held,
  };
}

/** A wall of stone across +z, three blocks tall, two blocks ahead of the origin. */
function wallAhead() {
  const blocks = [];
  for (let x = -3; x <= 3; x++) {
    for (let y = 0; y < 3; y++) {
      blocks.push(createWorldBlock("STONE", [x, y, 2] as BlockCellPosition));
    }
  }
  return createWorldCollision([], blocks, 16);
}

function fly(
  steps: number,
  held: Partial<ClientControlsInput>,
  start: IPlayerMovementStepState = {
    position: [0.5, 0, 0.5],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(MAX_STAMINA),
  },
  world = wallAhead(),
): IPlayerMovementStepState & { sprinting: boolean; crouching: boolean } {
  let state = { ...start, sprinting: false, crouching: false };
  for (let i = 0; i < steps; i++) {
    state = stepPlayerMovement(input(held), state, {
      world,
      maxStamina: MAX_STAMINA,
      movementMode: "noclip_flight",
    });
  }
  return state;
}

const SECOND: number = Math.round(1 / PHYSICS_FIXED_TIMESTEP);

describe("no-clip flight", () => {
  it("flies straight through a wall that stops a walker", () => {
    const walker = (() => {
      let state: IPlayerMovementStepState = {
        position: [0.5, 0, 0.5],
        velocity: [0, 0, 0],
        stamina: fullSprintStamina(MAX_STAMINA),
      };
      for (let i = 0; i < SECOND; i++) {
        state = stepPlayerMovement(input({ moveForward: true }), state, {
          world: wallAhead(),
          maxStamina: MAX_STAMINA,
        });
      }
      return state;
    })();
    expect(walker.position[2]).toBeLessThan(2);

    const flier = fly(SECOND, { moveForward: true });
    expect(flier.position[2]).toBeGreaterThan(4);
    expect(flier.position[1]).toBe(0);
  });

  it("hovers with nothing held: no gravity, and it comes to rest", () => {
    const hovering = fly(SECOND, {}, {
      position: [0.5, 40, 0.5],
      velocity: [3, -20, 0],
      stamina: fullSprintStamina(MAX_STAMINA),
    });
    expect(hovering.velocity).toEqual([0, 0, 0]);
    expect(hovering.position[1]).toBeGreaterThan(38);
  });

  it("rises with jump and sinks with crouch — even into the ground — at the flying speed", () => {
    const risen = fly(SECOND, { jump: true });
    expect(risen.velocity[1]).toBeCloseTo(NOCLIP_FLIGHT_SPEED, 1);
    expect(risen.position[1]).toBeGreaterThan(5);

    const sunk = fly(SECOND, { crouch: true });
    expect(sunk.position[1]).toBeLessThan(-5);
    // Sinking is not a crouch: nobody is drawn crouched mid-air
    expect(sunk.crouching).toBe(false);
  });

  it("flies faster with sprint, without spending stamina or counting as a sprint", () => {
    const fast = fly(SECOND, { moveForward: true, sprint: true }, {
      position: [0.5, 0, 0.5],
      velocity: [0, 0, 0],
      stamina: { stamina: 2, exhausted: false },
    });
    expect(fast.velocity[2]).toBeCloseTo(NOCLIP_FLIGHT_SPEED * NOCLIP_FLIGHT_SPRINT_MULTIPLIER, 1);
    expect(fast.sprinting).toBe(false);
    expect(fast.stamina.stamina).toBeGreaterThan(2);
  });

  it("is held inside the world's height range", () => {
    const [position, velocity] = stepNoclipFlight(
      input({ jump: true }),
      [0, NOCLIP_FLIGHT_MAX_Y, 0],
      [0, NOCLIP_FLIGHT_SPEED, 0],
    );
    expect(position[1]).toBe(NOCLIP_FLIGHT_MAX_Y);
    expect(velocity[1]).toBe(0);
  });

  it("is predicted exactly as the server steps it", () => {
    const world = wallAhead();
    const engine = new PhysicsEngine();
    engine.setWorldCollision(world);
    engine.addPlayer(UID, [0.5, 0, 0.5], [0, 0, 0]);
    engine.setPlayerMaxStamina(UID, MAX_STAMINA);
    engine.setPlayerMovementMode(UID, "noclip_flight");
    expect(engine.getPlayerMovementMode(UID)).toBe("noclip_flight");

    let server: IPlayerMovementStepState = {
      position: [0.5, 0, 0.5],
      velocity: [0, 0, 0],
      stamina: fullSprintStamina(MAX_STAMINA),
    };
    const held: Partial<ClientControlsInput>[] = [
      { moveForward: true },
      { moveForward: true, jump: true },
      { moveRight: true, crouch: true, sprint: true },
      {},
    ];
    let sequence = 0;
    for (const keys of held) {
      for (let i = 0; i < 20; i++) {
        const next = input(keys, sequence++);
        engine.step(PHYSICS_FIXED_TIMESTEP, () => engine.bufferInput(UID, next));
        server = stepPlayerMovement(next, server, {
          world,
          maxStamina: MAX_STAMINA,
          movementMode: "noclip_flight",
        });
      }
    }
    const predicted: TVector3 = engine.getPosition(UID);
    expect(predicted).toEqual(server.position);
    expect(engine.getVelocity(UID)).toEqual(server.velocity);
  });

  it("walks again once the mode is set back", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(UID, [0.5, 5, 0.5], [0, 0, 0]);
    engine.setPlayerMovementMode(UID, "noclip_flight");
    engine.setPlayerMovementMode(UID, "walking");
    for (let i = 0; i < SECOND; i++) {
      engine.step(PHYSICS_FIXED_TIMESTEP, () => engine.bufferInput(UID, input({}, i)));
    }
    // Back under gravity: fallen to the flat ground
    expect(engine.getPosition(UID)[1]).toBe(0);
  });
});
