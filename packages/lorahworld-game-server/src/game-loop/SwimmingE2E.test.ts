// SwimmingE2E.test.ts
//
// Swimming end to end: the lake test world served by the real game loop,
// with a client-side prediction engine running the same inputs beside it.
// Wading in off the beach, floating, diving and hauling out onto the pier
// must be what the server decides — and what the client predicts, step for
// step, swimming or not.

import { describe, expect, test } from "bun:test";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { createWorldCollision } from "@lorahworld/common/Blocks";
import {
  PhysicsEngine,
  PHYSICS_FIXED_TIMESTEP,
  SWIM_FLOAT_SUBMERSION,
} from "@lorahworld/common/physics";
import {
  DefaultCharacterAppearance,
  getPlayerCollisionBody,
} from "@lorahworld/common/player";
import { LakeTestWorld, lakeTestWorldLayout } from "@lorahworld/common/TestWorlds";
import {
  heldInput,
  makeTestWorldHarness,
  server_config,
  type ITestWorldHarness,
} from "@/tests/test-world-harness";

type TVector3 = [number, number, number];

const layout = lakeTestWorldLayout();
const body = getPlayerCollisionBody(DefaultCharacterAppearance);
/** Where the default character floats in the lake (its surface is at 0). */
const FLOAT_Y = -SWIM_FLOAT_SUBMERSION * body.height;

/** Fixed physics steps the server runs on a given tick (1 or 2 at 40 Hz). */
function substepsAt(tick: number): number {
  const perTick: number = 1 / (server_config.tickrate * PHYSICS_FIXED_TIMESTEP);
  return Math.round((tick + 1) * perTick) - Math.round(tick * perTick);
}

const seconds = (s: number): number => Math.round(s * server_config.tickrate);

interface ISwimSession {
  harness: ITestWorldHarness;
  worstMisprediction: number;
  swimMispredictions: number;
  /** The server's swimming flag after each tick. */
  swimHistory: boolean[];
  /** Hold an input for up to `ticks` ticks, stopping early once `until` holds. */
  hold: (
    overrides: Partial<ClientControlsInput>,
    ticks: number,
    until?: () => boolean,
  ) => void;
}

function startSwimming(start: TVector3): ISwimSession {
  const harness = makeTestWorldHarness(LakeTestWorld);
  harness.spawn();
  harness.teleport(start);
  const client = new PhysicsEngine();
  client.setMovementFriction({
    ground_friction: harness.state.ground_friction,
    air_friction: harness.state.air_friction,
  });
  client.addPlayer(harness.uid, [...start], [0, 0, 0]);
  client.setPlayerCollisionBody(harness.uid, body);
  let sequence = 0;
  const predicted = new Map<number, TVector3>();
  const predictedSwim = new Map<number, boolean>();
  const session: ISwimSession = {
    harness,
    worstMisprediction: 0,
    swimMispredictions: 0,
    swimHistory: [],
    hold(overrides, ticks, until) {
      for (let tick = 0; tick < ticks && !until?.(); tick++) {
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
          predictedSwim.set(input.sequence, client.isPlayerSwimming(harness.uid));
          inputs.push(input);
        }
        harness.runTick(inputs);
        const movement = harness.state.player_positions[harness.uid]!;
        session.swimHistory.push(movement.swimming ?? false);
        const acked = movement.last_input_sequence;
        if (acked === undefined) {
          continue;
        }
        if (predictedSwim.get(acked) !== (movement.swimming ?? false)) {
          session.swimMispredictions++;
        }
        const prediction = predicted.get(acked);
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

describe("swimming e2e", () => {
  test("a player wades in off the beach, swims out over the deep and floats there", () => {
    const session = startSwimming([layout.beach_x - 2, layout.land_y, 2]);
    // East (the harness's default input strafes east) into the lake
    session.hold({}, seconds(4));
    const [x, y] = session.harness.position();
    expect(x).toBeGreaterThan(layout.deep_x);
    expect(session.swimHistory.at(-1)).toBe(true);
    // Paddling along at the float line
    expect(y).toBeCloseTo(FLOAT_Y, 1);
    // Idle, it floats exactly there
    session.hold({ moveRight: false }, seconds(2));
    expect(session.harness.position()[1]).toBeCloseTo(FLOAT_Y, 3);
    expect(session.harness.state.player_states[session.harness.uid]!.breath).toBeUndefined();
    expect(session.worstMisprediction).toBeLessThan(1e-9);
    expect(session.swimMispredictions).toBe(0);
  });

  test("a swimmer dives on crouch, holds their breath, and floats back up", () => {
    const session = startSwimming([layout.deep_x + 6, FLOAT_Y, 2]);
    session.hold({ moveRight: false, crouch: true }, seconds(3));
    const uid = session.harness.uid;
    expect(session.harness.position()[1]).toBeCloseTo(layout.deep_floor_y, 6);
    expect(session.harness.state.player_positions[uid]!.crouching).toBe(false);
    expect(session.harness.state.player_states[uid]!.breath).toBeLessThan(10);
    session.hold({ moveRight: false }, seconds(6));
    expect(session.harness.position()[1]).toBeCloseTo(FLOAT_Y, 2);
    expect(session.worstMisprediction).toBeLessThan(1e-9);
    expect(session.swimMispredictions).toBe(0);
  });

  test("a swimmer hauls out onto the pier holding jump and swimming at it", () => {
    const pier_x = (layout.pier.min_x + layout.pier.max_x) / 2 + 4;
    // In the water south of the pier, swimming north (forward at the
    // legacy heading) at its side
    const session = startSwimming([pier_x, FLOAT_Y, layout.pier.max_z + 3]);
    const onDeck = (): boolean => session.harness.position()[1] >= layout.pier.top_y - 1e-6;
    session.hold({ moveRight: false, moveForward: true, jump: true }, seconds(2), onDeck);
    expect(onDeck()).toBe(true);
    // Let go up on the deck: it stands there, dripping
    session.hold({ moveRight: false }, seconds(1));
    const [, y, z] = session.harness.position();
    expect(y).toBeCloseTo(layout.pier.top_y, 6);
    // Standing on the deck's edge: the footprint over the deck
    expect(z - body.radius).toBeLessThan(layout.pier.max_z + 1);
    expect(z).toBeGreaterThan(layout.pier.min_z);
    expect(session.swimHistory.at(-1)).toBe(false);
    expect(session.worstMisprediction).toBeLessThan(1e-9);
    expect(session.swimMispredictions).toBe(0);
  });
});
