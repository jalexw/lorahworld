// ParkourE2E.test.ts
//
// The parkour suite end to end: the parkour test world served by the real
// game loop — chunks and course blocks streamed as the player moves, inputs
// queued and consumed a fixed step at a time — with a client-side
// prediction engine running the same inputs beside it, the way a real
// client does. What a player climbs, fits through and is stopped by must be
// what the server decides, and the client must predict the very same thing
// step for step (or every wall would rubber-band).

import { describe, expect, test } from "bun:test";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { createWorldCollision } from "@lorahworld/common/Blocks";
import {
  PhysicsEngine,
  PHYSICS_FIXED_TIMESTEP,
  type IPlayerCollisionBody,
} from "@lorahworld/common/physics";
import {
  DefaultCharacterAppearance,
  getPlayerCollisionBody,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import {
  ParkourTestWorld,
  parkourCourseLayout,
} from "@lorahworld/common/TestWorlds";
import {
  heldInput,
  makeTestWorldHarness,
  server_config,
  type ITestWorldHarness,
} from "@/tests/test-world-harness";

const course = parkourCourseLayout();
const TALL_APPEARANCE: PlayerAppearanceDefinition = {
  ...DefaultCharacterAppearance,
  height: 1.2,
};

type TVector3 = [number, number, number];

/** Fixed physics steps the server runs on a given tick (1 or 2 at 40 Hz). */
function substepsAt(tick: number): number {
  const perTick: number = 1 / (server_config.tickrate * PHYSICS_FIXED_TIMESTEP);
  return Math.round((tick + 1) * perTick) - Math.round(tick * perTick);
}

/** How deep the body pokes into the nearest solid block of the world. */
function deepestBlockOverlap(
  harness: ITestWorldHarness,
  body: IPlayerCollisionBody,
): number {
  const [x, y, z] = harness.position();
  let deepest = 0;
  for (const block of Object.values(harness.state.blocks.blocks)) {
    const [bx, by, bz] = block.position;
    const along = (min: number, max: number, cell: number): number =>
      Math.min(max, cell + 1) - Math.max(min, cell);
    deepest = Math.max(
      deepest,
      Math.min(
        along(x - body.radius, x + body.radius, bx),
        along(y, y + body.height, by),
        along(z - body.radius, z + body.radius, bz),
      ),
    );
  }
  return deepest;
}

interface IParkourSession {
  harness: ITestWorldHarness;
  body: IPlayerCollisionBody;
  client: PhysicsEngine;
  /** Deepest the server's body ever went into a block. */
  deepestOverlap: number;
  /** Largest gap between an acknowledged server position and the prediction. */
  worstMisprediction: number;
  /**
   * Hold an input for up to `ticks` server ticks (a fixed step's input at a
   * time), stopping early once `until` holds.
   */
  hold: (
    overrides: Partial<ClientControlsInput>,
    ticks: number,
    until?: () => boolean,
  ) => void;
}

/**
 * A player on the course at `start`, with its client twin predicting from
 * the same world the server streamed and the same body the server uses.
 */
function startParkour(
  start: TVector3,
  appearance: PlayerAppearanceDefinition = DefaultCharacterAppearance,
): IParkourSession {
  const harness = makeTestWorldHarness(ParkourTestWorld, { appearance });
  harness.spawn();
  harness.teleport(start);
  const body = getPlayerCollisionBody(appearance);
  const client = new PhysicsEngine();
  client.setMovementFriction({
    ground_friction: harness.state.ground_friction,
    air_friction: harness.state.air_friction,
  });
  client.addPlayer(harness.uid, [...start], [0, 0, 0]);
  client.setPlayerCollisionBody(harness.uid, body);
  let sequence = 0;
  const predicted = new Map<number, TVector3>();
  const session: IParkourSession = {
    harness,
    body,
    client,
    deepestOverlap: 0,
    worstMisprediction: 0,
    hold(overrides, ticks, until) {
      for (let tick = 0; tick < ticks && !until?.(); tick++) {
        // The client collides with whatever the server has streamed so far
        client.setWorldCollision(
          createWorldCollision(
            Object.values(harness.state.terrain.terrains),
            harness.state.blocks,
            server_config.chunk_size,
          ),
        );
        const inputs: ClientControlsInput[] = [];
        for (let n = 0; n < substepsAt(harness.state.server_tick); n++) {
          const input = heldInput(harness.uid, sequence++, overrides);
          client.bufferInput(harness.uid, input);
          client.step(PHYSICS_FIXED_TIMESTEP);
          predicted.set(input.sequence, client.getPosition(harness.uid));
          inputs.push(input);
        }
        harness.runTick(inputs);
        session.deepestOverlap = Math.max(
          session.deepestOverlap,
          deepestBlockOverlap(harness, body),
        );
        const acked =
          harness.state.player_positions[harness.uid]!.last_input_sequence;
        const prediction =
          acked === undefined ? undefined : predicted.get(acked);
        if (prediction) {
          const [x, y, z] = harness.position();
          session.worstMisprediction = Math.max(
            session.worstMisprediction,
            Math.hypot(x - prediction[0], y - prediction[1], z - prediction[2]),
          );
        }
      }
    },
  };
  return session;
}

/** Ticks for about `seconds` of play. */
const seconds = (s: number): number => Math.round(s * server_config.tickrate);

describe("parkour test world e2e", () => {
  test("a player jumps up onto the one-block ledge", () => {
    const { ledge } = course;
    const session = startParkour(ledge.start);
    session.hold(
      { jump: true },
      seconds(2),
      () => session.harness.position()[0] > ledge.face_x + 1,
    );
    // Let go and stand still until the hop in progress has landed
    session.hold({ moveRight: false }, seconds(1));
    const [x, y] = session.harness.position();
    expect(x).toBeGreaterThan(ledge.face_x);
    expect(x).toBeLessThan(ledge.far_x);
    expect(y).toBe(ledge.top_y);
    expect(session.deepestOverlap).toBeLessThan(1e-4);
    expect(session.worstMisprediction).toBeLessThan(1e-9);
  });

  test("a player walks the one-block hallway end to end without entering its walls", () => {
    const { hallway } = course;
    const session = startParkour(hallway.start);
    session.hold({}, seconds(3));
    expect(session.harness.position()[0]).toBeGreaterThan(hallway.max_x);
    expect(session.deepestOverlap).toBeLessThan(1e-4);
    expect(session.worstMisprediction).toBeLessThan(1e-9);
  });

  test("sprint-jumping at the two-block wall never gets a player over or into it", () => {
    const { wall } = course;
    const session = startParkour(wall.start);
    const sprintEast: Partial<ClientControlsInput> = {
      moveRight: false,
      moveForward: true,
      cameraYaw: Math.PI / 2, // forward = +x
      sprint: true,
      jump: true,
    };
    session.hold(sprintEast, seconds(3));
    expect(
      session.harness.position()[0] + session.body.radius,
    ).toBeLessThanOrEqual(wall.face_x);
    expect(session.deepestOverlap).toBeLessThan(1e-4);
    expect(session.worstMisprediction).toBeLessThan(1e-9);
  });

  test("the tunnel lets the default character through and stops a too-tall one — on the client too", () => {
    const { tunnel } = course;
    const fits = startParkour(tunnel.start);
    fits.hold({}, seconds(3));
    expect(fits.harness.position()[0]).toBeGreaterThan(tunnel.max_x);
    expect(fits.deepestOverlap).toBeLessThan(1e-4);
    expect(fits.worstMisprediction).toBeLessThan(1e-9);

    const tall = startParkour(tunnel.start, TALL_APPEARANCE);
    expect(tall.body.height).toBeGreaterThan(tunnel.ceiling_y);
    tall.hold({}, seconds(3));
    expect(
      tall.harness.position()[0] + tall.body.radius,
    ).toBeLessThanOrEqual(tunnel.min_x);
    expect(tall.deepestOverlap).toBeLessThan(1e-4);
    // The client predicted the same stop at the mouth: its body is the
    // character's, not the default one's
    expect(tall.worstMisprediction).toBeLessThan(1e-9);
  });
});
