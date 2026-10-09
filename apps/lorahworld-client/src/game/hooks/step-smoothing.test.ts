import { describe, expect, test } from "bun:test";
import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { createWorldCollision } from "@lorahworld/common/Blocks";
import { PhysicsEngine } from "@lorahworld/common/physics";
import {
  listParkourStations,
  parkourCourseLayout,
  parkourStationBlocks,
} from "@lorahworld/common/TestWorlds";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import {
  advanceStepSmoothing,
  INITIAL_STEP_SMOOTHING,
  MAX_SMOOTHED_STEP,
  STEP_SMOOTHING_MIN_SPEED,
  type IStepSmoothing,
} from "./step-smoothing";

const FRAME = 1 / 60;

/** Feed (height, grounded) frames through the smoother; the drawn heights. */
function draw(frames: readonly [y: number, grounded: boolean][], delta = FRAME): number[] {
  let smoothing: IStepSmoothing = INITIAL_STEP_SMOOTHING;
  return frames.map(([y, grounded]) => {
    smoothing = advanceStepSmoothing(smoothing, y, grounded, delta);
    return y + smoothing.offset;
  });
}

describe("easing steps up and down", () => {
  test("a half-block step up starts from where the drawing was, then rises to it within a tenth of a second", () => {
    const frames: [number, boolean][] = [
      ...Array.from({ length: 5 }, (): [number, boolean] => [0, true]),
      ...Array.from({ length: 10 }, (): [number, boolean] => [0.5, true]),
    ];
    const drawn = draw(frames);
    expect(drawn[5]).toBeLessThan(0.2); // no pop: a third of the way up
    for (let i = 6; i < drawn.length; i++) {
      expect(drawn[i]!).toBeGreaterThanOrEqual(drawn[i - 1]!);
    }
    expect(drawn[11]).toBe(0.5); // caught up by six frames on
  });

  test("a step down is eased the same way", () => {
    const drawn = draw([
      [1, true],
      [1, true],
      [0.5, true],
      [0.5, true],
    ]);
    expect(drawn[2]).toBeGreaterThan(0.8);
    expect(drawn[3]).toBeLessThan(drawn[2]!);
  });

  test("walking over gentle slopes is drawn exactly where the body is", () => {
    // Rising at just under the catch-up speed, frame after frame
    const rise: number = (STEP_SMOOTHING_MIN_SPEED - 0.5) * FRAME;
    const frames = Array.from({ length: 30 }, (_, i): [number, boolean] => [i * rise, true]);
    expect(draw(frames)).toEqual(frames.map(([y]) => y));
  });

  test("jumps, falls and landings are never smoothed", () => {
    const frames: [number, boolean][] = [
      [0, true],
      [0.13, false],
      [0.4, false],
      [0.2, false],
      [0, true], // landed: the frame before was in the air
      [0, true],
    ];
    expect(draw(frames)).toEqual(frames.map(([y]) => y));
  });

  test("a change bigger than a block (a teleport) snaps", () => {
    const drawn = draw([
      [0, true],
      [0, true],
      [MAX_SMOOTHED_STEP + 4, true],
    ]);
    expect(drawn[2]).toBe(MAX_SMOOTHED_STEP + 4);
  });

  test("an easing under way carries on through a jump, and the lag never passes a block", () => {
    let smoothing = advanceStepSmoothing(INITIAL_STEP_SMOOTHING, 0, true, FRAME);
    smoothing = advanceStepSmoothing(smoothing, 0.5, true, FRAME);
    const after_step: number = smoothing.offset;
    expect(after_step).toBeLessThan(0);
    smoothing = advanceStepSmoothing(smoothing, 0.6, false, FRAME);
    expect(smoothing.offset).toBeGreaterThan(after_step);
    // A long frame finishes it rather than overshooting
    smoothing = advanceStepSmoothing(smoothing, 0.7, false, 1);
    expect(smoothing.offset).toBe(0);
    // Many steps in one go keep at most a block of lag
    let piled = INITIAL_STEP_SMOOTHING;
    for (let i = 0; i < 10; i++) {
      piled = advanceStepSmoothing(piled, i * 0.9, true, 0);
    }
    expect(Math.abs(piled.offset)).toBeLessThanOrEqual(MAX_SMOOTHED_STEP);
  });
});

describe("walking up the parkour course's stone stairs", () => {
  const { stone_stairs: stairs } = parkourCourseLayout();
  const ground: TerrainDefinition = {
    type: "terrain",
    terrain_type: "GRASS",
    geometry_type: "flat",
    id: "7a1e6f0e-3c1d-4d8e-9b5a-0c2f4e6a8b10",
    width: 200,
    length: 200,
    origin: [-100, 0, -100],
  };

  /** Walk the flight east at `fps`, drawing the body as the client does. */
  function climb(fps: number) {
    const uid = "00000000-0000-4000-8000-000000000001";
    const engine = new PhysicsEngine();
    engine.setWorldCollision(
      createWorldCollision([ground], listParkourStations().flatMap(parkourStationBlocks), 10),
    );
    engine.addPlayer(uid, [...stairs.start], [0, 0, 0]);
    let sequence = 0;
    let smoothing: IStepSmoothing = INITIAL_STEP_SMOOTHING;
    const raw: number[] = [];
    const drawn: number[] = [];
    for (let frame = 0; frame < 3 * fps; frame++) {
      engine.step(1 / fps, () => {
        const input: ClientControlsInput = {
          type: "input",
          uid,
          socket_id: "step-smoothing",
          sequence: sequence++,
          timestamp: 0,
          moveForward: false,
          moveBackward: false,
          moveLeft: false,
          moveRight: engine.getPosition(uid)[0] < stairs.landing_x + 1,
          jump: false,
          crouch: false,
          sprint: false,
          cameraYaw: Math.PI, // "right" walks east
        };
        engine.bufferInput(uid, input);
      });
      const y: number = engine.getRenderPosition(uid)[1];
      smoothing = advanceStepSmoothing(smoothing, y, engine.getVelocity(uid)[1] === 0, 1 / fps);
      raw.push(y);
      drawn.push(y + smoothing.offset);
    }
    return { raw, drawn };
  }

  const biggestRise = (heights: readonly number[]): number =>
    Math.max(...heights.slice(1).map((y, i) => y - heights[i]!));

  test.each([[60], [144]])("at %i fps the drawn climb has no half-block pops, and ends on the landing", (fps) => {
    const { raw, drawn } = climb(fps);
    expect(raw[raw.length - 1]).toBe(stairs.top_y);
    expect(drawn[drawn.length - 1]).toBe(stairs.top_y);
    // The body pops up half a block (spread over a fixed step's frames)...
    expect(biggestRise(raw)).toBeGreaterThan(0.5 * Math.min(1, 60 / fps) - 0.05);
    // ...the drawing never rises faster than a smooth climb
    expect(biggestRise(drawn)).toBeLessThan(0.25 * (60 / fps) + 1e-9);
    // ...and never trails the body by more than a step and a bit
    for (let i = 0; i < raw.length; i++) {
      expect(raw[i]! - drawn[i]!).toBeLessThan(0.75);
      expect(drawn[i]! - raw[i]!).toBeLessThan(1e-9);
    }
  });
});
