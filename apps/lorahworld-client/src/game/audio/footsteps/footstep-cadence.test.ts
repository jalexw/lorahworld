import { describe, expect, test } from "bun:test";
import { GRAVITY, JUMP_FORCE, SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
import {
  advanceFootsteps,
  createFootstepEvent,
  createFootstepState,
  FOOTSTEP_CADENCES,
  type FootstepEventKind,
  type IFootstepState,
} from "./footstep-cadence";

const FRAME = 1 / 60;

/** Run the tracker over `seconds` at a steady velocity; the times (s) and kinds of what the feet did. */
function run(
  velocity: readonly [number, number, number],
  seconds: number,
  opts: { crouching?: boolean; sprinting?: boolean; state?: IFootstepState } = {},
): { at: number; kind: FootstepEventKind; loudness: number }[] {
  const state = opts.state ?? createFootstepState();
  const event = createFootstepEvent();
  const out: { at: number; kind: FootstepEventKind; loudness: number }[] = [];
  for (let t = 0; t < seconds; t += FRAME) {
    const kind = advanceFootsteps(state, velocity, opts.crouching ?? false, opts.sprinting ?? false, FRAME, event);
    if (kind !== "none") {
      out.push({ at: t, kind, loudness: event.loudness });
    }
  }
  return out;
}

function meanGap(times: number[]): number {
  return (times[times.length - 1]! - times[0]!) / (times.length - 1);
}

describe("footstep cadence", () => {
  test("standing still makes no steps", () => {
    expect(run([0, 0, 0], 3)).toHaveLength(0);
  });

  // The jog clip's cycle is two steps: a step every half cycle at its speed
  test("a jog steps twice per cycle of the jog clip, the first soon after setting off", () => {
    const steps = run([WALK_SPEED, 0, 0], 5);
    const cycle = FOOTSTEP_CADENCES.running!.cycle_seconds;
    expect(steps.every((step) => step.kind === "step")).toBe(true);
    expect(meanGap(steps.map((s) => s.at))).toBeCloseTo(cycle / 2, 1);
    expect(steps[0]!.at).toBeLessThan(cycle / 2);
  });

  test("a sprint steps faster and louder than a jog, a crouch slower and softer", () => {
    const jog = run([WALK_SPEED, 0, 0], 6);
    const sprint = run([WALK_SPEED * SPRINT_SPEED_MULTIPLIER, 0, 0], 6, { sprinting: true });
    const crouch = run([1.9, 0, 0], 6, { crouching: true });
    expect(meanGap(sprint.map((s) => s.at))).toBeLessThan(meanGap(jog.map((s) => s.at)));
    expect(meanGap(crouch.map((s) => s.at))).toBeGreaterThan(meanGap(jog.map((s) => s.at)));
    expect(sprint[0]!.loudness).toBeGreaterThan(jog[0]!.loudness);
    expect(crouch[0]!.loudness).toBeLessThan(jog[0]!.loudness);
  });

  test("no steps in the air", () => {
    expect(run([WALK_SPEED, -3, 0], 2)).toHaveLength(0);
  });

  test("coming down from a jump lands, then steps carry on half a cycle later", () => {
    const state = createFootstepState();
    const event = createFootstepEvent();
    // Up and down through a jump at the jog
    let vy: number = JUMP_FORCE;
    const kinds: FootstepEventKind[] = [];
    while (vy > -JUMP_FORCE) {
      kinds.push(advanceFootsteps(state, [WALK_SPEED, vy, 0], false, false, FRAME, event));
      vy += GRAVITY * FRAME;
    }
    expect(kinds.every((kind) => kind === "none")).toBe(true);
    expect(advanceFootsteps(state, [WALK_SPEED, 0, 0], false, false, FRAME, event)).toBe("land");
    expect(event.impact).toBeGreaterThan(0);
    expect(event.impact).toBeLessThan(0.5);
    const after = run([WALK_SPEED, 0, 0], 1, { state });
    expect(after[0]!.at).toBeGreaterThan(FOOTSTEP_CADENCES.running!.cycle_seconds * 0.3);
  });

  test("a long fall lands harder than a jump", () => {
    const fall = (speed: number): number => {
      const state = createFootstepState();
      const event = createFootstepEvent();
      for (let i = 0; i < 30; i++) {
        advanceFootsteps(state, [0, -speed, 0], false, false, FRAME, event);
      }
      advanceFootsteps(state, [0, 0, 0], false, false, FRAME, event);
      return event.kind === "land" ? event.impact : -1;
    };
    expect(fall(20)).toBe(1);
    expect(fall(20)).toBeGreaterThan(fall(JUMP_FORCE));
    // Stepping down a little is not a landing
    expect(fall(2)).toBe(-1);
  });

  test("a bump of the head mid-jump (a frame without vertical speed) is not a step", () => {
    const state = createFootstepState();
    const event = createFootstepEvent();
    for (let i = 0; i < 10; i++) {
      advanceFootsteps(state, [WALK_SPEED, 4, 0], false, false, FRAME, event);
    }
    expect(advanceFootsteps(state, [WALK_SPEED, 0, 0], false, false, FRAME, event)).toBe("none");
  });
});
