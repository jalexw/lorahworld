import { describe, it, expect } from "bun:test";
import { PhysicsEngine } from "./PhysicsEngine";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { createWorldCollision } from "@/Blocks/block-collision";
import { createWorldBlock } from "@/Blocks/Block";
import { getPlayerCollisionBody } from "@/player/character-metrics";

const uid: string = crypto.randomUUID();

function makeInput(overrides: Partial<ClientControlsInput> = {}): ClientControlsInput {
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

describe("PhysicsEngine", () => {
  it("addPlayer/removePlayer/hasPlayer lifecycle", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    expect(engine.hasPlayer(uid)).toBe(false);

    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    expect(engine.hasPlayer(uid)).toBe(true);

    engine.removePlayer(uid);
    expect(engine.hasPlayer(uid)).toBe(false);
  });

  it("step with no input applies gravity", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 5, 0], [0, 0, 0]);

    engine.step(1 / 60);

    const pos = engine.getPosition(uid);
    const vel = engine.getVelocity(uid);

    // Player should have fallen (gravity applied)
    expect(pos[1]).toBeLessThan(5);
    expect(vel[1]).toBeLessThan(0);
  });

  it("step with movement input moves player", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ moveRight: true }));

    engine.step(1 / 60);

    const pos = engine.getPosition(uid);
    expect(pos[0]).toBeGreaterThan(0);
  });

  it("step with jump input gives positive vy when on ground", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ jump: true }));

    engine.step(1 / 60);

    const pos = engine.getPosition(uid);
    const vel = engine.getVelocity(uid);
    // After jump force + gravity for one frame, velocity should still be positive
    expect(vel[1]).toBeGreaterThan(0);
    expect(pos[1]).toBeGreaterThan(0);
  });

  it("accumulator sub-stepping: step(1/25) runs ~2 sub-steps", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ moveForward: true }));

    // 1/25 = 0.04s, each sub-step is 1/60 ≈ 0.01667s → 2 sub-steps
    engine.step(1 / 25);

    const pos = engine.getPosition(uid);
    // moveForward decreases z
    expect(pos[2]).toBeLessThan(0);

    // Compare with single-step engine
    const singleEngine = new PhysicsEngine();
    singleEngine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    singleEngine.setPlayerInput(uid, makeInput({ moveForward: true }));
    singleEngine.step(1 / 60);

    const singlePos = singleEngine.getPosition(uid);
    // Two sub-steps should move further than one
    expect(Math.abs(pos[2])).toBeGreaterThan(Math.abs(singlePos[2]));
  });

  it("reconcile: replays unacknowledged inputs", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);

    // Buffer 3 inputs
    const input1 = makeInput({ sequence: 1, moveRight: true });
    const input2 = makeInput({ sequence: 2, moveRight: true });
    const input3 = makeInput({ sequence: 3, moveRight: true });

    engine.bufferInput(uid, input1);
    engine.bufferInput(uid, input2);
    engine.bufferInput(uid, input3);

    // Reconcile: server acknowledges input 1, starting from origin
    engine.reconcile(uid, [0, 0, 0], [0, 0, 0], 1);

    const pos = engine.getPosition(uid);
    // Inputs 2 and 3 should have been replayed (moving right)
    expect(pos[0]).toBeGreaterThan(0);

    // Compare: reconcile with all inputs acknowledged
    const engine2 = new PhysicsEngine();
    engine2.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine2.bufferInput(uid, input1);
    engine2.bufferInput(uid, input2);
    engine2.bufferInput(uid, input3);
    engine2.reconcile(uid, [0, 0, 0], [0, 0, 0], 3);

    const pos2 = engine2.getPosition(uid);
    // No inputs replayed, should be at origin
    expect(pos2[0]).toBe(0);
  });

  it("multiple players move independently", () => {
    const engine = new PhysicsEngine();

    const p1: string = crypto.randomUUID();
    const p2: string = crypto.randomUUID();

    engine.addPlayer(p1, [0, 0, 0], [0, 0, 0]);
    engine.addPlayer(p2, [10, 0, 0], [0, 0, 0]);

    engine.setPlayerInput(p1, makeInput({ moveRight: true, uid: p1 }));
    // p2 has no input

    engine.step(1 / 60);

    const pos1 = engine.getPosition(p1);
    const pos2 = engine.getPosition(p2);

    expect(pos1[0]).toBeGreaterThan(0);
    expect(pos2[0]).toBe(10); // p2 didn't move horizontally
  });

  it("getPlayerIds returns all player ids", () => {
    const engine = new PhysicsEngine();

    const p1: string = crypto.randomUUID();
    const p2: string = crypto.randomUUID();
    const p3: string = crypto.randomUUID();

    engine.addPlayer(p1, [0, 0, 0], [0, 0, 0]);
    engine.addPlayer(p2, [0, 0, 0], [0, 0, 0]);
    engine.addPlayer(p3, [0, 0, 0], [0, 0, 0]);

    const expectedIds = new Set([p1, p2, p3]);
    expect(expectedIds.difference(new Set(engine.getPlayerIds())).size).toBe(0);
  });

  it("setPlayerState updates position and velocity", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);

    engine.setPlayerState(uid, [5, 10, 15], [1, 2, 3]);

    expect(engine.getPosition(uid)).toEqual([5, 10, 15]);
    expect(engine.getVelocity(uid)).toEqual([1, 2, 3]);
  });

  it("starts every player as the default character's body, and takes theirs", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    expect(engine.getPlayerCollisionBody(uid)).toBeUndefined();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    expect(engine.getPlayerCollisionBody(uid)).toEqual(getPlayerCollisionBody(null));

    const tall = getPlayerCollisionBody({ height: 1.2 });
    engine.setPlayerCollisionBody(uid, tall);
    expect(engine.getPlayerCollisionBody(uid)).toEqual(tall);
    // Nonsense keeps what the player had rather than poisoning the step
    engine.setPlayerCollisionBody(uid, {
      radius: Number.NaN,
      height: -1,
      crouch_height: Number.POSITIVE_INFINITY,
    });
    expect(engine.getPlayerCollisionBody(uid)).toEqual(tall);
  });

  it("collides with the world it is given: a roof stops a jump", () => {
    const engine = new PhysicsEngine();
    const uid: string = crypto.randomUUID();
    const height: number = getPlayerCollisionBody(null).height;
    engine.setWorldCollision(
      createWorldCollision([], [createWorldBlock("STONE", [0, 3, 0])], 10),
    );
    engine.addPlayer(uid, [0.5, 0, 0.5], [0, 0, 0]);
    engine.setPlayerInput(uid, makeInput({ jump: true }));
    let highest = 0;
    for (let frame = 0; frame < 60; frame++) {
      engine.step(1 / 60);
      highest = Math.max(highest, engine.getPosition(uid)[1]);
    }
    expect(highest + height).toBeLessThanOrEqual(3 + 1e-9);
    expect(highest).toBeGreaterThan(0);

    // Without the world it is open sky again
    engine.setWorldCollision(null);
    engine.setPlayerState(uid, [0.5, 0, 0.5], [0, 0, 0]);
    for (let frame = 0; frame < 20; frame++) {
      engine.step(1 / 60);
      highest = Math.max(highest, engine.getPosition(uid)[1]);
    }
    expect(highest).toBeGreaterThan(1);
  });
});
