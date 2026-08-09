import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
import type { ClientControlsInput } from "@/ClientControlsInput";
import {
  createTerrainHeightSampler,
  MAX_PLAYER_STEP_UP_HEIGHT,
} from "@/Terrain/TerrainGeometry";
import type { TerrainDefinition } from "@/Terrain";

const uid: string = crypto.randomUUID();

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
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
    cameraYaw: Math.PI, // legacy world-axis heading
    ...overrides,
  };
}

// A 10-unit flat tile at y=0, an eastward ramp up to y=2 next to it, and a
// 2-unit-high plateau east of the ramp.
const RAMP_WORLD: readonly TerrainDefinition[] = [
  {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "GRASS",
    id: "11111111-1111-4111-8111-111111111111",
    width: 10,
    length: 10,
    origin: [0, 0, 0],
  },
  {
    type: "terrain",
    geometry_type: "steep_ramp",
    terrain_type: "GRASS",
    id: "22222222-2222-4222-8222-222222222222",
    width: 10,
    length: 10,
    origin: [10, 0, 0],
    ascending: "east",
    rise: 2,
  },
  {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "GRASS",
    id: "33333333-3333-4333-8333-333333333333",
    width: 10,
    length: 10,
    origin: [20, 2, 0],
  },
];

// A flat tile at y=0 with a 3-unit-high plateau directly to the east.
const CLIFF_WORLD: readonly TerrainDefinition[] = [
  {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "GRASS",
    id: "11111111-1111-4111-8111-111111111111",
    width: 10,
    length: 10,
    origin: [0, 0, 0],
  },
  {
    type: "terrain",
    geometry_type: "flat",
    terrain_type: "STONE",
    id: "22222222-2222-4222-8222-222222222222",
    width: 10,
    length: 10,
    origin: [10, 3, 0],
  },
];

describe("updatePlayerPosition with a terrain ground sampler", () => {
  it("walks up a ramp while staying grounded", () => {
    const sampler = createTerrainHeightSampler(RAMP_WORLD, 10);
    let position: [number, number, number] = [8, 0, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    const input = makeInput({ moveRight: true });

    // Walk east until reaching the middle of the plateau (the test world is
    // finite, so walking further would step off its far edge)
    let steps = 0;
    while (position[0] < 25 && steps < 600) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
      // Never falls through the ground
      expect(position[1]).toBeGreaterThanOrEqual(sampler(position[0], position[2]) - 1e-6);
      steps++;
    }

    // Made it up the ramp and onto the plateau
    expect(position[0]).toBeGreaterThan(20);
    expect(position[1]).toBeCloseTo(2, 5);
  });

  it("is blocked by a cliff wall when walking into it", () => {
    const sampler = createTerrainHeightSampler(CLIFF_WORLD, 10);
    let position: [number, number, number] = [8, 0, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    const input = makeInput({ moveRight: true });

    for (let step = 0; step < 600; step++) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
    }

    // Still on the low side, pressed against the wall
    expect(position[0]).toBeLessThanOrEqual(10);
    expect(position[1]).toBeCloseTo(0, 5);
  });

  it("slides along a wall instead of stopping dead", () => {
    // A long north-south wall so the player cannot slide around its end
    const LONG_WALL_WORLD: readonly TerrainDefinition[] = [
      { ...CLIFF_WORLD[0]! },
      { ...CLIFF_WORLD[1]!, origin: [10, 3, -40], length: 80 },
    ];
    const sampler = createTerrainHeightSampler(LONG_WALL_WORLD, 10);
    let position: [number, number, number] = [9.9, 0, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    // Pushing diagonally into the wall: east is blocked, south is free
    const input = makeInput({ moveRight: true, moveBackward: true });

    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
    }

    expect(position[0]).toBeLessThanOrEqual(10);
    expect(position[2]).toBeGreaterThan(5); // slid southward along the wall
  });

  it("falls off a ledge onto the lower ground", () => {
    const sampler = createTerrainHeightSampler(CLIFF_WORLD, 10);
    // Standing on the plateau, walking west off the edge
    let position: [number, number, number] = [12, 3, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    const input = makeInput({ moveLeft: true });

    for (let step = 0; step < 600; step++) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
    }

    expect(position[0]).toBeLessThan(10);
    expect(position[1]).toBeCloseTo(0, 5);
  });

  it("lets players hop up ledges no taller than a jump", () => {
    const LOW_LEDGE_WORLD: readonly TerrainDefinition[] = [
      { ...CLIFF_WORLD[0]! },
      { ...CLIFF_WORLD[1]!, origin: [10, 1, 0] },
    ];
    const sampler = createTerrainHeightSampler(LOW_LEDGE_WORLD, 10);
    let position: [number, number, number] = [9.5, 0, 5];
    let velocity: [number, number, number] = [0, 0, 0];

    // A 1-unit ledge is taller than MAX_PLAYER_STEP_UP_HEIGHT...
    expect(1).toBeGreaterThan(MAX_PLAYER_STEP_UP_HEIGHT);

    // ...so walking alone cannot climb it, but jumping while moving can.
    const input = makeInput({ moveRight: true, jump: true });
    for (let step = 0; step < 600; step++) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
    }

    expect(position[0]).toBeGreaterThan(10);
    expect(position[1]).toBeGreaterThanOrEqual(1 - 1e-6);
  });

  it("matches legacy flat-world behaviour when no sampler is given", () => {
    let position: [number, number, number] = [0, 0, 0];
    let velocity: [number, number, number] = [0, 0, 0];
    [position, velocity] = updatePlayerPosition(
      makeInput({ moveForward: true }),
      position,
      velocity,
    );
    expect(position[2]).toBeLessThan(0);
    expect(position[1]).toBe(0);
  });
});
