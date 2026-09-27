import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
import {
  SPRINT_JUMP_BOOST,
  SPRINT_SPEED_MULTIPLIER,
  WALK_SPEED,
} from "./PlayerMovementTuning";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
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

type Vec = [number, number, number];

function horizontalSpeed(velocity: Vec): number {
  return Math.hypot(velocity[0], velocity[2]);
}

/** Speed after `steps` fixed steps from a standing start on flat ground. */
function speedAfter(input: ClientControlsInput, steps: number = 600): number {
  let position: Vec = [0, 0, 0];
  let velocity: Vec = [0, 0, 0];
  for (let step = 0; step < steps; step++) {
    [position, velocity] = updatePlayerPosition(input, position, velocity);
  }
  return horizontalSpeed(velocity);
}

describe("updatePlayerPosition walking", () => {
  it("settles at the walking speed on one axis and on a diagonal alike", () => {
    expect(speedAfter(makeInput({ moveForward: true }))).toBeCloseTo(WALK_SPEED, 4);
    expect(speedAfter(makeInput({ moveLeft: true }))).toBeCloseTo(WALK_SPEED, 4);
    expect(speedAfter(makeInput({ moveForward: true, moveRight: true }))).toBeCloseTo(
      WALK_SPEED,
      4,
    );
  });

  it("gets up to speed within a quarter of a second, like Minecraft", () => {
    expect(speedAfter(makeInput({ moveForward: true }), 15)).toBeGreaterThan(
      WALK_SPEED * 0.9,
    );
  });

  it("stops within a quarter of a second of letting go", () => {
    let position: Vec = [0, 0, 0];
    let velocity: Vec = [0, 0, 0];
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true }),
        position,
        velocity,
      );
    }
    for (let step = 0; step < 15; step++) {
      [position, velocity] = updatePlayerPosition(makeInput(), position, velocity);
    }
    expect(horizontalSpeed(velocity)).toBe(0);
  });
});

describe("updatePlayerPosition sprinting", () => {
  it("runs faster than walking by the sprint multiplier", () => {
    const walking = speedAfter(makeInput({ moveForward: true }));
    const sprinting = speedAfter(makeInput({ moveForward: true, sprint: true }));
    expect(sprinting).toBeCloseTo(walking * SPRINT_SPEED_MULTIPLIER, 4);
  });

  it("only sprints while pushing forward", () => {
    const walking = speedAfter(makeInput({ moveRight: true }));
    expect(speedAfter(makeInput({ moveRight: true, sprint: true }))).toBeCloseTo(walking, 4);
    expect(speedAfter(makeInput({ moveBackward: true, sprint: true }))).toBeCloseTo(walking, 4);
  });

  it("keeps sprinting while strafing", () => {
    const sprinting = speedAfter(makeInput({ moveForward: true, sprint: true }));
    expect(
      speedAfter(makeInput({ moveForward: true, moveLeft: true, sprint: true })),
    ).toBeCloseTo(sprinting, 4);
  });

  it("cannot sprint while crouching", () => {
    const crouching = speedAfter(makeInput({ moveForward: true, crouch: true }));
    expect(
      speedAfter(makeInput({ moveForward: true, crouch: true, sprint: true })),
    ).toBeCloseTo(crouching, 4);
  });

  it("stacks with the Speed stat", () => {
    const sprinting = speedAfter(makeInput({ moveForward: true, sprint: true }));
    let position: Vec = [0, 0, 0];
    let velocity: Vec = [0, 0, 0];
    for (let step = 0; step < 600; step++) {
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true, sprint: true }),
        position,
        velocity,
        undefined,
        2,
      );
    }
    expect(horizontalSpeed(velocity)).toBeCloseTo(sprinting * 2, 4);
  });

  it("throws the player forward on a sprint-jump", () => {
    const run = (sprint: boolean): number => {
      let position: Vec = [0, 0, 0];
      let velocity: Vec = [0, 0, 0];
      for (let step = 0; step < 120; step++) {
        [position, velocity] = updatePlayerPosition(
          makeInput({ moveForward: true, sprint }),
          position,
          velocity,
        );
      }
      const before: number = horizontalSpeed(velocity);
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true, sprint, jump: true }),
        position,
        velocity,
      );
      expect(velocity[1]).toBeGreaterThan(0);
      return horizontalSpeed(velocity) - before;
    };
    // A walking jump adds nothing sideways; a sprint-jump adds the boost
    // (less the step's friction)
    expect(run(false)).toBeCloseTo(0, 6);
    expect(run(true)).toBeGreaterThan(SPRINT_JUMP_BOOST * 0.75);
    expect(run(true)).toBeLessThanOrEqual(SPRINT_JUMP_BOOST);
  });

  it("covers more ground per jump when sprint-jumping than sprinting", () => {
    const distanceOverOneJump = (jump: boolean): number => {
      let position: Vec = [0, 0, 0];
      let velocity: Vec = [0, 0, 0];
      const input = makeInput({ moveForward: true, sprint: true });
      for (let step = 0; step < 120; step++) {
        [position, velocity] = updatePlayerPosition(input, position, velocity);
      }
      const start: number = position[2];
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true, sprint: true, jump }),
        position,
        velocity,
      );
      // ...then ride the jump out (about 0.64 s of air time)
      for (let step = 0; step < 40; step++) {
        [position, velocity] = updatePlayerPosition(input, position, velocity);
      }
      return start - position[2];
    };
    expect(distanceOverOneJump(true)).toBeGreaterThan(distanceOverOneJump(false) * 1.15);
  });
});

describe("updatePlayerPosition airborne", () => {
  it("cannot build up more than the walking speed while airborne", () => {
    // Held far above the ground the player only ever gets the air rules:
    // however long they push, they settle at the same target speed as on
    // the ground rather than piling on speed under the air's weak drag
    let position: Vec = [0, 100, 0];
    let velocity: Vec = [0, 0, 0];
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true }),
        [position[0], 100, position[2]],
        [velocity[0], 0, velocity[2]],
      );
    }
    expect(horizontalSpeed(velocity)).toBeLessThanOrEqual(WALK_SPEED + 1e-6);
    expect(horizontalSpeed(velocity)).toBeGreaterThan(WALK_SPEED * 0.8);
  });

  it("sheds excess speed in the air instead of keeping it", () => {
    let position: Vec = [0, 100, 0];
    let velocity: Vec = [0, 0, -20];
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true }),
        [position[0], 100, position[2]],
        [velocity[0], 0, velocity[2]],
      );
    }
    expect(horizontalSpeed(velocity)).toBeLessThan(20 * 0.5);
    expect(horizontalSpeed(velocity)).toBeGreaterThan(WALK_SPEED);
  });

  it("has weaker control in the air than on the ground", () => {
    const groundSpeed: number = speedAfter(makeInput({ moveForward: true }), 5);
    let position: Vec = [0, 100, 0];
    let velocity: Vec = [0, 0, 0];
    for (let step = 0; step < 5; step++) {
      [position, velocity] = updatePlayerPosition(
        makeInput({ moveForward: true }),
        [position[0], 100, position[2]],
        [velocity[0], 0, velocity[2]],
      );
    }
    expect(horizontalSpeed(velocity)).toBeLessThan(groundSpeed / 2);
  });

  it("jumps about one and a quarter units high, like Minecraft", () => {
    let position: Vec = [0, 0, 0];
    let velocity: Vec = [0, 0, 0];
    let apex = 0;
    let airborneSteps = 0;
    [position, velocity] = updatePlayerPosition(makeInput({ jump: true }), position, velocity);
    while (position[1] > 0 && airborneSteps < 120) {
      apex = Math.max(apex, position[1]);
      [position, velocity] = updatePlayerPosition(makeInput(), position, velocity);
      airborneSteps++;
    }
    expect(apex).toBeGreaterThan(1.1);
    expect(apex).toBeLessThan(1.4);
    // Roughly 0.6 s of air time
    expect(airborneSteps * PHYSICS_FIXED_TIMESTEP).toBeGreaterThan(0.5);
    expect(airborneSteps * PHYSICS_FIXED_TIMESTEP).toBeLessThan(0.8);
  });
});
