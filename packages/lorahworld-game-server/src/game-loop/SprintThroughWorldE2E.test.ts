// SprintThroughWorldE2E.test.ts
//
// Sprinting through the world end to end, server side: a player holds
// sprint across a generated biome_v2 world (hills, forests, water) through
// the real game loop — real join and spawn, chunks streamed as they cross
// borders, sprint inputs queued and consumed a fixed step at a time,
// stamina draining, running dry and recovering — while a client beside it
// predicts every step from only the chunks streamed to it and reconciles
// to every broadcast (tests/sprint-session/). The sprint must feel like
// sprinting: the client never predicts anything the server does not do (a
// misprediction is a rubber-band, and sprinting makes each one 1.6× as
// long), the ground ahead is always streamed before the player gets there,
// and every border crossing sends only the column coming into range. How
// much the ticks cost while doing it is the sprint benchmark's
// (`bun run perf:sprint`); the client's side of each crossing is the
// client's SprintStreaming suite.

import { beforeAll, describe, expect, test } from "bun:test";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
import { server_config } from "@/tests/test-world-harness";
import { startSprintSession, type ISprintSession } from "@/tests/sprint-session/sprint-session";

/** Seconds of holding sprint: enough to run dry, recover and sprint again. */
const SPRINT_SECONDS = 20 as const satisfies number;

let session: ISprintSession;
const payloadChunks: number[] = [];

beforeAll(() => {
  session = startSprintSession({
    onTerrainPayload: (event) => payloadChunks.push(event.chunks?.length ?? 0),
  });
  payloadChunks.length = 0;
  for (let tick = 0; tick < SPRINT_SECONDS * server_config.tickrate; tick++) {
    session.tick();
  }
});

describe("sprinting through a generated world (biome_v2) e2e", () => {
  test("covers ground at a sprint, crossing chunk border after chunk border", () => {
    const { record } = session;
    // Ten seconds of sprint then walking and sprinting by turns: well over
    // the walk's distance in the same time, steering round what is in the way
    expect(record.path_length).toBeGreaterThan(WALK_SPEED * SPRINT_SECONDS * 1.1);
    expect(record.crossings).toBeGreaterThanOrEqual(12);
    expect(record.sprinting_ticks).toBeGreaterThan(
      ((10 * server_config.tickrate) / SPRINT_SPEED_MULTIPLIER) | 0,
    );
  });

  test("runs dry, recovers and sprints again, the stamina tree training as it goes", () => {
    expect(session.record.exhausted).toBe(true);
    expect(session.record.sprinted_after_exhaustion).toBe(true);
    expect(session.record.stamina_experience).toBeGreaterThan(0);
  });

  test("the client predicts every step exactly, from only what was streamed to it", () => {
    expect(session.record.worst_misprediction).toBeLessThan(1e-9);
    expect(session.record.worst_stamina_misprediction).toBeLessThan(1e-9);
  });

  test("the ground ahead is always streamed before the player reaches it", () => {
    // Every chunk within the push radius, after every tick
    expect(session.record.most_missing_chunks).toBe(0);
  });

  test("each border crossing sends only the column coming into range", () => {
    const column: number = 2 * server_config.chunk_render_distance + 1;
    expect(payloadChunks.length).toBeGreaterThanOrEqual(session.record.crossings);
    for (const chunks of payloadChunks) {
      // A straight crossing brings one column, a diagonal two
      expect(chunks).toBeLessThanOrEqual(2 * column - 1);
    }
    // Pushes are stateless — a player doubling back is sent a column it
    // had — but a run along a heading is never sent anything twice
    expect(session.streamed.resent_chunks).toBe(0);
  });
});
