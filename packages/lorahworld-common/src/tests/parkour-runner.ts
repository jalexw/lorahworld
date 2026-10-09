// parkour-runner.ts
//
// Test helper for the parkour suites: a player body on the parkour test
// world's course, stepped through the same `stepPlayerMovement` the server
// simulates with, that checks after every step — independently of the
// collision code under test — that the body (standing or crouched, as the
// step ran) overlaps no solid block and never sinks below the ground. A
// block is measured by the boxes its shape fills (a stair's tread and step).

import type { ClientControlsInput } from "@/ClientControlsInput";
import { createWorldCollision } from "@/Blocks/block-collision";
import {
  BLOCK_SIZE,
  blockCellMinCorner,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { solidBlockCell } from "@/Blocks/block-collision-shapes";
import type { TerrainDefinition } from "@/Terrain";
import {
  listParkourStations,
  parkourStationBlocks,
  PARKOUR_TEST_WORLD_GROUND_Y,
} from "@/TestWorlds";
import {
  fullSprintStamina,
  SPRINT_STAMINA_BASE_MAX,
  stepPlayerMovement,
  type IPlayerMovementStepState,
} from "@/physics";
import {
  cellBoxes,
  playerCollisionBox,
  type ICollisionBox,
  type IPlayerCollisionBody,
  type IWorldCollision,
} from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";

type TVector3 = [number, number, number];

/** How deep an overlap has to be before it counts as passing into a block. */
export const PARKOUR_OVERLAP_TOLERANCE = 1e-4;

/** The course's blocks, as the parkour test world generates them. */
export function parkourCourseBlocks(): WorldBlockDefinition[] {
  return listParkourStations().flatMap(parkourStationBlocks);
}

/** One flat grass tile under the whole course (and well beyond it). */
const PARKOUR_GROUND: TerrainDefinition = {
  type: "terrain",
  terrain_type: "GRASS",
  geometry_type: "flat",
  id: "7a1e6f0e-3c1d-4d8e-9b5a-0c2f4e6a8b10",
  width: 200,
  length: 200,
  origin: [-100, PARKOUR_TEST_WORLD_GROUND_Y, -100],
};

export function parkourCourseCollision(): IWorldCollision {
  return createWorldCollision([PARKOUR_GROUND], parkourCourseBlocks(), 10);
}

/** The camera heading that makes "forward" walk along (dx, dz). */
export function headingTowards(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}

/** A held input walking forward along `yaw` (east unless told otherwise). */
export function parkourInput(
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    uid: "00000000-0000-4000-8000-000000000000",
    socket_id: "parkour",
    sequence: 0,
    timestamp: 0,
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    cameraYaw: headingTowards(1, 0),
    ...overrides,
  };
}

/**
 * How far (the smallest axis overlap) a body box pokes into a block — into
 * the deepest of the boxes its shape fills.
 */
export function blockOverlapDepth(
  position: readonly [number, number, number],
  body: ICollisionBox,
  block: WorldBlockDefinition,
): number {
  const cell = solidBlockCell(block);
  if (!cell) {
    return 0;
  }
  const [x, y, z] = position;
  const [bx, by, bz] = block.position;
  /** The overlap along one axis of the body's span and the box's. */
  const along = (min: number, max: number, cell: number, from: number, to: number): number =>
    Math.min(max, blockCellMinCorner(cell) + to * BLOCK_SIZE) -
    Math.max(min, blockCellMinCorner(cell) + from * BLOCK_SIZE);
  let deepest = 0;
  for (const box of cellBoxes(cell)) {
    deepest = Math.max(
      deepest,
      Math.min(
        along(x - body.radius, x + body.radius, bx, box.min_x, box.max_x),
        along(y, y + body.height, by, box.min_y, box.max_y),
        along(z - body.radius, z + body.radius, bz, box.min_z, box.max_z),
      ),
    );
  }
  return deepest;
}

export interface IParkourRunner {
  readonly body: IPlayerCollisionBody;
  position(): TVector3;
  velocity(): TVector3;
  /** Whether the latest step ran crouched (held, or held down). */
  crouching(): boolean;
  /** Every step on which the body passed into a block or the ground. */
  readonly violations: string[];
  /** The highest the feet have been. */
  readonly maxFeetY: number;
  step(input: ClientControlsInput | null): void;
  /**
   * Hold `input` for up to `max_steps` steps, stopping early once `until`
   * holds; returns the steps taken.
   */
  hold(
    input: ClientControlsInput | null,
    max_steps: number,
    until?: (runner: IParkourRunner) => boolean,
  ): number;
}

export function createParkourRunner(
  start: readonly [number, number, number],
  opts: { appearance?: { height?: number; rigStyle?: string } | null } = {},
): IParkourRunner {
  const collision: IWorldCollision = parkourCourseCollision();
  const blocks: WorldBlockDefinition[] = parkourCourseBlocks();
  const body: IPlayerCollisionBody = getPlayerCollisionBody(
    opts.appearance ?? null,
  );
  let state: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  let steps = 0;
  let crouching = false;
  const runner: IParkourRunner = {
    body,
    violations: [],
    maxFeetY: start[1],
    position: () => [...state.position],
    velocity: () => [...state.velocity],
    crouching: () => crouching,
    step(input) {
      const {
        sprinting: _sprinting,
        crouching: crouched,
        ...next
      } = stepPlayerMovement(input, state, {
        world: collision,
        body,
        maxStamina: SPRINT_STAMINA_BASE_MAX,
      });
      state = next;
      crouching = crouched;
      const box: ICollisionBox = playerCollisionBox(body, crouching);
      steps++;
      (runner as { maxFeetY: number }).maxFeetY = Math.max(
        runner.maxFeetY,
        state.position[1],
      );
      if (state.position[1] < PARKOUR_TEST_WORLD_GROUND_Y - PARKOUR_OVERLAP_TOLERANCE) {
        runner.violations.push(`step ${steps}: below the ground at ${state.position}`);
      }
      for (const block of blocks) {
        const depth: number = blockOverlapDepth(state.position, box, block);
        if (depth > PARKOUR_OVERLAP_TOLERANCE) {
          runner.violations.push(
            `step ${steps}: ${depth.toFixed(4)} into block ${block.position} at ${state.position}`,
          );
        }
      }
    },
    hold(input, max_steps, until) {
      let taken = 0;
      while (taken < max_steps && !until?.(runner)) {
        runner.step(input);
        taken++;
      }
      return taken;
    },
  };
  return runner;
}
