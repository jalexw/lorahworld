import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
import type { ClientControlsInput } from "@/ClientControlsInput";
import {
  createTerrainHeightSampler,
  MAX_PLAYER_STEP_UP_HEIGHT,
} from "@/Terrain/TerrainGeometry";
import type { TerrainDefinition } from "@/Terrain";
import { WALK_SPEED } from "./PlayerMovementTuning";
import {
  PLAYER_COLLISION_RADIUS,
  bodySupportHeight,
  terrainOnlyWorldCollision,
} from "./collision";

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
    sprint: false,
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

    // Still on the low side, its body pressed flush against the wall
    expect(position[0] + PLAYER_COLLISION_RADIUS).toBeLessThanOrEqual(10);
    expect(position[0] + PLAYER_COLLISION_RADIUS).toBeCloseTo(10, 2);
    expect(position[1]).toBeCloseTo(0, 5);
  });

  it("slides along a wall instead of stopping dead", () => {
    // A long north-south wall so the player cannot slide around its end
    const LONG_WALL_WORLD: readonly TerrainDefinition[] = [
      { ...CLIFF_WORLD[0]! },
      { ...CLIFF_WORLD[1]!, origin: [10, 3, -40], length: 80 },
    ];
    const sampler = createTerrainHeightSampler(LONG_WALL_WORLD, 10);
    // Its body's east side a hair short of the wall
    let position: [number, number, number] = [
      10 - PLAYER_COLLISION_RADIUS - 0.01,
      0,
      5,
    ];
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

    expect(position[0] + PLAYER_COLLISION_RADIUS).toBeLessThanOrEqual(10);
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
    // (Stop a couple of units onto the ledge: the plateau is finite.)
    const input = makeInput({ moveRight: true, jump: true });
    let steps = 0;
    while (position[0] < 12 && steps < 600) {
      [position, velocity] = updatePlayerPosition(
        input,
        position,
        velocity,
        sampler,
      );
      steps++;
    }

    expect(position[0]).toBeGreaterThan(10);
    expect(position[1]).toBeGreaterThanOrEqual(1 - 1e-6);
  });

  it("stays planted on the ground walking down a ramp", () => {
    // Standing on the plateau, walking west down the ramp to the low tile
    const sampler = createTerrainHeightSampler(RAMP_WORLD, 10);
    const world = terrainOnlyWorldCollision(sampler);
    let position: [number, number, number] = [22, 2, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    const input = makeInput({ moveLeft: true });

    let steps = 0;
    let topSpeed = 0;
    while (position[0] > 5 && steps < 600) {
      [position, velocity] = updatePlayerPosition(input, position, velocity, sampler);
      // Never leaves the ground going downhill (so never gets the air's
      // weak friction), and gains no speed from the descent. (The body's
      // footing on a slope is its uphill edge, like a box resting on it.)
      const footing = bodySupportHeight(
        world,
        position[0],
        position[2],
        position[1],
        PLAYER_COLLISION_RADIUS,
      );
      expect(position[1]).toBeCloseTo(footing, 6);
      expect(velocity[1]).toBe(0);
      topSpeed = Math.max(topSpeed, Math.hypot(velocity[0], velocity[2]));
      steps++;
    }
    expect(position[0]).toBeLessThanOrEqual(5);
    expect(position[1]).toBeCloseTo(0, 5);
    expect(topSpeed).toBeLessThanOrEqual(WALK_SPEED + 1e-6);
  });

  it("still falls off a drop deeper than a step", () => {
    const sampler = createTerrainHeightSampler(CLIFF_WORLD, 10);
    // Walking west off the 3-unit plateau: the first step with the whole
    // body past the edge must leave the player airborne, not snapped down
    // the cliff face
    const edge_x = 10 - PLAYER_COLLISION_RADIUS;
    let position: [number, number, number] = [edge_x + 0.02, 3, 5];
    let velocity: [number, number, number] = [0, 0, 0];
    const input = makeInput({ moveLeft: true });
    let steps = 0;
    while (position[0] >= edge_x && steps < 60) {
      [position, velocity] = updatePlayerPosition(input, position, velocity, sampler);
      // Standing on the plateau for as long as any of the body is over it
      if (position[0] >= edge_x) {
        expect(position[1]).toBe(3);
      }
      steps++;
    }
    expect(position[0]).toBeLessThan(edge_x);
    expect(position[1]).toBeGreaterThan(2.5);
    expect(velocity[1]).toBeLessThan(0);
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
