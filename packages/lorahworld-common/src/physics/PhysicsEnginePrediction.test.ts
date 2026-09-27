import { describe, it, expect } from "bun:test";
import { PhysicsEngine } from "./PhysicsEngine";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  CORRECTION_RETENTION_PER_STEP,
  TELEPORT_CORRECTION_DISTANCE,
} from "./PredictionSmoothing";
import {
  SPRINT_STAMINA_BASE_MAX,
  SPRINT_STAMINA_DRAIN_PER_SECOND,
} from "./SprintStamina";
import type { ClientControlsInput } from "@/ClientControlsInput";

const uid: string = crypto.randomUUID();

function makeInput(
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
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
    cameraYaw: Math.PI,
    ...overrides,
  };
}

describe("PhysicsEngine fixed-step driving", () => {
  it("runs the callback once before each fixed step", () => {
    const engine = new PhysicsEngine();
    let steps = 0;
    engine.step(PHYSICS_FIXED_TIMESTEP * 2.5, () => steps++);
    expect(steps).toBe(2);
    expect(engine.getInterpolationAlpha()).toBeCloseTo(0.5, 6);
    engine.step(PHYSICS_FIXED_TIMESTEP * 0.6, () => steps++);
    expect(steps).toBe(3);
    expect(engine.getInterpolationAlpha()).toBeCloseTo(0.1, 6);
  });

  it("lets the callback buffer the input the step then runs with", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    let sequence = 0;
    engine.step(PHYSICS_FIXED_TIMESTEP, () => {
      engine.bufferInput(uid, makeInput({ sequence: sequence++ }));
    });
    expect(engine.getPosition(uid)[0]).toBeGreaterThan(0);
  });
});

describe("PhysicsEngine render position", () => {
  it("interpolates between the last two fixed steps", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput());
    engine.step(PHYSICS_FIXED_TIMESTEP);
    const previous = 0;
    const current = engine.getPosition(uid)[0];
    expect(current).toBeGreaterThan(previous);
    // Right on the step: shows the previous position
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo(previous, 10);
    // Half a step of frame time later: half way to the current one
    engine.step(PHYSICS_FIXED_TIMESTEP / 2);
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo((previous + current) / 2, 10);
  });

  it("does not jump when a reconciliation corrects the prediction", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    let sequence = 0;
    engine.step(PHYSICS_FIXED_TIMESTEP * 10, () => {
      engine.bufferInput(uid, makeInput({ sequence: sequence++ }));
    });
    const shownBefore = engine.getRenderPosition(uid);
    const predicted = engine.getPosition(uid);

    // The server disagrees by a small amount and has seen every input
    engine.reconcile(
      uid,
      [predicted[0] - 0.2, predicted[1], predicted[2] + 0.1],
      engine.getVelocity(uid),
      sequence - 1,
    );
    const shownAfter = engine.getRenderPosition(uid);
    expect(shownAfter[0]).toBeCloseTo(shownBefore[0], 10);
    expect(shownAfter[2]).toBeCloseTo(shownBefore[2], 10);
    // ...while the simulation itself took the server's word for it
    expect(engine.getPosition(uid)[0]).toBeCloseTo(predicted[0] - 0.2, 10);
  });

  it("glides the correction away over the following steps", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ moveRight: false }));
    // Standing still, the server puts the player 0.5 further along
    engine.reconcile(uid, [0.5, 0, 0], [0, 0, 0], 0);
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo(0, 10);
    engine.step(PHYSICS_FIXED_TIMESTEP);
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo(
      0.5 - 0.5 * CORRECTION_RETENTION_PER_STEP,
      10,
    );
    engine.step(PHYSICS_FIXED_TIMESTEP * 60);
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo(0.5, 3);
  });

  it("snaps to a teleport-sized correction", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ moveRight: false }));
    const far: number = TELEPORT_CORRECTION_DISTANCE * 2;
    engine.reconcile(uid, [far, 0, 0], [0, 0, 0], 0);
    expect(engine.getRenderPosition(uid)[0]).toBeCloseTo(far, 10);
  });

  it("snaps when the state is set outright", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput());
    engine.step(PHYSICS_FIXED_TIMESTEP * 1.5);
    engine.setPlayerState(uid, [3, 0, 3], [0, 0, 0]);
    expect(engine.getRenderPosition(uid)).toEqual([3, 0, 3]);
  });

  it("replays exactly like the server so an exact acknowledgement leaves no correction", () => {
    const client = new PhysicsEngine();
    const server = new PhysicsEngine();
    client.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    server.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    const inputs: ClientControlsInput[] = [];
    client.step(PHYSICS_FIXED_TIMESTEP * 6, () => {
      const input = makeInput({ sequence: inputs.length });
      inputs.push(input);
      client.bufferInput(uid, input);
    });
    // The server has run the first four of those inputs, one per step
    for (const input of inputs.slice(0, 4)) {
      server.setPlayerInput(uid, input);
      server.step(PHYSICS_FIXED_TIMESTEP);
    }
    const shown = client.getRenderPosition(uid);
    client.reconcile(uid, server.getPosition(uid), server.getVelocity(uid), 3);
    expect(client.getRenderPosition(uid)[0]).toBeCloseTo(shown[0], 10);
    expect(client.getRenderPosition(uid)[2]).toBeCloseTo(shown[2], 10);
  });
});

describe("PhysicsEngine sprint stamina prediction", () => {
  const sprint = (sequence: number): ClientControlsInput =>
    makeInput({ moveRight: false, moveForward: true, sprint: true, sequence });

  it("starts players with a full base pool and drains it while sprinting", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    expect(engine.getPlayerStamina(uid)).toEqual({
      stamina: SPRINT_STAMINA_BASE_MAX,
      exhausted: false,
      max_stamina: SPRINT_STAMINA_BASE_MAX,
    });
    let sequence = 0;
    engine.step(1, () => engine.bufferInput(uid, sprint(sequence++)));
    expect(engine.isPlayerSprinting(uid)).toBe(true);
    expect(engine.getPlayerStamina(uid).stamina).toBeCloseTo(
      SPRINT_STAMINA_BASE_MAX -
        SPRINT_STAMINA_DRAIN_PER_SECOND * PHYSICS_FIXED_TIMESTEP * sequence,
      6,
    );
  });

  it("stops predicting a sprint once the stamina runs out", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerMaxStamina(uid, 5);
    expect(engine.getPlayerStamina(uid).stamina).toBe(5);
    let sequence = 0;
    // Half a second of sprinting spends the whole 5
    engine.step(0.6, () => engine.bufferInput(uid, sprint(sequence++)));
    expect(engine.isPlayerSprinting(uid)).toBe(false);
    expect(engine.getPlayerStamina(uid).exhausted).toBe(true);
  });

  it("reconciles stamina so the step the sprint runs out on is predicted exactly", () => {
    const client = new PhysicsEngine();
    const server = new PhysicsEngine();
    for (const engine of [client, server]) {
      engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
      engine.setPlayerMaxStamina(uid, 3);
    }
    const inputs: ClientControlsInput[] = [];
    client.step(PHYSICS_FIXED_TIMESTEP * 40, () => {
      const input = sprint(inputs.length);
      inputs.push(input);
      client.bufferInput(uid, input);
    });
    // The server has run the first ten, while the player could still sprint
    for (const input of inputs.slice(0, 10)) {
      server.setPlayerInput(uid, input);
      server.step(PHYSICS_FIXED_TIMESTEP);
    }
    expect(server.isPlayerSprinting(uid)).toBe(true);
    const shown = client.getRenderPosition(uid);
    const predictedStamina = client.getPlayerStamina(uid);
    client.reconcile(
      uid,
      server.getPosition(uid),
      server.getVelocity(uid),
      9,
      server.getPlayerStamina(uid),
    );
    // Replaying the rest from the server's stamina lands where the
    // prediction already was: no correction, and the same exhaustion
    expect(client.getRenderPosition(uid)[2]).toBeCloseTo(shown[2], 10);
    expect(client.getPlayerStamina(uid)).toEqual(predictedStamina);
    expect(client.isPlayerSprinting(uid)).toBe(false);
  });

  it("takes the server's word for stamina it mispredicted", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.reconcile(uid, [0, 0, 0], [0, 0, 0], 0, {
      stamina: 0,
      exhausted: true,
    });
    engine.step(PHYSICS_FIXED_TIMESTEP, () => engine.bufferInput(uid, sprint(1)));
    expect(engine.isPlayerSprinting(uid)).toBe(false);
  });
});
