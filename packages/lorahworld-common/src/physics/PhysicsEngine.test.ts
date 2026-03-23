import { describe, it, expect } from "bun:test";
import { PhysicsEngine } from "./PhysicsEngine";
import type { ClientControlsInput } from "@/ClientControlsInput";

function makeInput(overrides: Partial<ClientControlsInput> = {}): ClientControlsInput {
  return {
    type: "input",
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    timestamp: Date.now(),
    username: "testuser",
    socket_id: "sock1",
    sequence: 0,
    ...overrides,
  };
}

describe("PhysicsEngine", () => {
  it("addPlayer/removePlayer/hasPlayer lifecycle", () => {
    const engine = new PhysicsEngine();
    expect(engine.hasPlayer("p1")).toBe(false);

    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    expect(engine.hasPlayer("p1")).toBe(true);

    engine.removePlayer("p1");
    expect(engine.hasPlayer("p1")).toBe(false);
  });

  it("step with no input applies gravity", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 5, 0], [0, 0, 0]);

    engine.step(1 / 60);

    const pos = engine.getPosition("p1");
    const vel = engine.getVelocity("p1");

    // Player should have fallen (gravity applied)
    expect(pos[1]).toBeLessThan(5);
    expect(vel[1]).toBeLessThan(0);
  });

  it("step with movement input moves player", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput("p1", makeInput({ moveRight: true }));

    engine.step(1 / 60);

    const pos = engine.getPosition("p1");
    expect(pos[0]).toBeGreaterThan(0);
  });

  it("step with jump input gives positive vy when on ground", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput("p1", makeInput({ jump: true }));

    engine.step(1 / 60);

    const pos = engine.getPosition("p1");
    const vel = engine.getVelocity("p1");
    // After jump force + gravity for one frame, velocity should still be positive
    expect(vel[1]).toBeGreaterThan(0);
    expect(pos[1]).toBeGreaterThan(0);
  });

  it("accumulator sub-stepping: step(1/25) runs ~2 sub-steps", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    engine.setPlayerInput("p1", makeInput({ moveForward: true }));

    // 1/25 = 0.04s, each sub-step is 1/60 ≈ 0.01667s → 2 sub-steps
    engine.step(1 / 25);

    const pos = engine.getPosition("p1");
    // moveForward decreases z
    expect(pos[2]).toBeLessThan(0);

    // Compare with single-step engine
    const singleEngine = new PhysicsEngine();
    singleEngine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    singleEngine.setPlayerInput("p1", makeInput({ moveForward: true }));
    singleEngine.step(1 / 60);

    const singlePos = singleEngine.getPosition("p1");
    // Two sub-steps should move further than one
    expect(Math.abs(pos[2])).toBeGreaterThan(Math.abs(singlePos[2]));
  });

  it("reconcile: replays unacknowledged inputs", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);

    // Buffer 3 inputs
    const input1 = makeInput({ sequence: 1, moveRight: true });
    const input2 = makeInput({ sequence: 2, moveRight: true });
    const input3 = makeInput({ sequence: 3, moveRight: true });

    engine.bufferInput("p1", input1);
    engine.bufferInput("p1", input2);
    engine.bufferInput("p1", input3);

    // Reconcile: server acknowledges input 1, starting from origin
    engine.reconcile("p1", [0, 0, 0], [0, 0, 0], 1);

    const pos = engine.getPosition("p1");
    // Inputs 2 and 3 should have been replayed (moving right)
    expect(pos[0]).toBeGreaterThan(0);

    // Compare: reconcile with all inputs acknowledged
    const engine2 = new PhysicsEngine();
    engine2.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    engine2.bufferInput("p1", input1);
    engine2.bufferInput("p1", input2);
    engine2.bufferInput("p1", input3);
    engine2.reconcile("p1", [0, 0, 0], [0, 0, 0], 3);

    const pos2 = engine2.getPosition("p1");
    // No inputs replayed, should be at origin
    expect(pos2[0]).toBe(0);
  });

  it("multiple players move independently", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);
    engine.addPlayer("p2", [10, 0, 0], [0, 0, 0]);

    engine.setPlayerInput("p1", makeInput({ moveRight: true, username: "p1" }));
    // p2 has no input

    engine.step(1 / 60);

    const pos1 = engine.getPosition("p1");
    const pos2 = engine.getPosition("p2");

    expect(pos1[0]).toBeGreaterThan(0);
    expect(pos2[0]).toBe(10); // p2 didn't move horizontally
  });

  it("getPlayerIds returns all player ids", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("a", [0, 0, 0], [0, 0, 0]);
    engine.addPlayer("b", [0, 0, 0], [0, 0, 0]);
    engine.addPlayer("c", [0, 0, 0], [0, 0, 0]);

    const ids = engine.getPlayerIds();
    expect(ids.sort()).toEqual(["a", "b", "c"]);
  });

  it("setPlayerState updates position and velocity", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p1", [0, 0, 0], [0, 0, 0]);

    engine.setPlayerState("p1", [5, 10, 15], [1, 2, 3]);

    expect(engine.getPosition("p1")).toEqual([5, 10, 15]);
    expect(engine.getVelocity("p1")).toEqual([1, 2, 3]);
  });
});
