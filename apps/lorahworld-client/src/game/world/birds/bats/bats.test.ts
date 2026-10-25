import { describe, expect, it } from "bun:test";
import type { IBirdConditions } from "../bird-conditions";
import type { IBirdTerrainSamplers } from "../bird-ground";
import type { BirdKindId } from "../bird-kinds";
import { BAT_HEIGHT_SWING, batOffset, createBatOffset } from "./bat-flight";
import { CAVERN_BAT_GRID, OVERWORLD_BAT_GRID, batColoniesNear, batColonyAt } from "./bat-spawns";
import { createBatTracker, type IBatTrackerInput } from "./bat-tracker";

const LAND: IBirdTerrainSamplers = { ground: () => 4, water: () => null, surface: () => "DIRT" };
const NIGHT: IBirdConditions = { hidden: false, cavern: false, day: 0, night: 1, roost: 0 };
const START = 500 * OVERWORLD_BAT_GRID.slot_seconds + 30;

function run(conditions: IBirdConditions, seconds = 4, from = START) {
  const tracker = createBatTracker();
  let drawn: { kind: BirdKindId; y: number; scale: number }[] = [];
  for (let t = 0; t <= seconds; t += 0.1) {
    drawn = [];
    const input: IBatTrackerInput = {
      world_seed: 7,
      now_s: from + t,
      dt: 0.1,
      camera_x: 0,
      camera_z: 0,
      conditions,
      samplers: LAND,
    };
    tracker.update(input, (kind, pose) => drawn.push({ kind, y: pose.y, scale: pose.scale }));
  }
  return { tracker, drawn };
}

describe("bat flight", () => {
  it("darts about its colony's spot, the same way on every client", () => {
    const out = createBatOffset();
    let travelled = 0;
    let last = { ...batOffset(3, 1, 100, 5, out) };
    for (let t = 100.02; t < 130; t += 0.02) {
      batOffset(3, 1, t, 5, out);
      expect(Math.hypot(out.dx, out.dz)).toBeLessThan(5 * 1.5);
      expect(Math.abs(out.dy)).toBeLessThan(BAT_HEIGHT_SWING * 1.5 + 0.2);
      // The velocity is the curve's own
      expect(Math.abs(out.dx - last.dx - out.vx * 0.02)).toBeLessThan(0.05);
      travelled += Math.hypot(out.dx - last.dx, out.dz - last.dz);
      last = { ...out };
    }
    expect(travelled / 30).toBeGreaterThan(3);
    expect(batOffset(3, 1, 117.3, 5, createBatOffset())).toEqual(batOffset(3, 1, 117.3, 5, createBatOffset()));
  });

  it("rolls colonies per cell and slot", () => {
    expect(batColonyAt(OVERWORLD_BAT_GRID, 1, 2, 3, 4)).toEqual(batColonyAt(OVERWORLD_BAT_GRID, 1, 2, 3, 4));
    const mid_slot = 900 * CAVERN_BAT_GRID.slot_seconds + 20;
    expect(batColoniesNear(CAVERN_BAT_GRID, 1, 0, 0, mid_slot).length).toBeGreaterThan(0);
  });
});

describe("the bat tracker", () => {
  it("brings bats out over the land at night, flying over the ground", () => {
    const { drawn } = run(NIGHT);
    expect(drawn.length).toBeGreaterThan(0);
    for (const bat of drawn) {
      expect(bat.kind).toBe("bat");
      expect(bat.y).toBeGreaterThan(4);
    }
  });

  it("keeps them in by day and in a storm, and always has some underground", () => {
    expect(run({ ...NIGHT, day: 1, night: 0 }).drawn).toHaveLength(0);
    expect(run({ ...NIGHT, night: 0 }).drawn).toHaveLength(0);
    const cavern = run({ hidden: false, cavern: true, day: 0, night: 1, roost: 0 });
    expect(cavern.drawn.length).toBeGreaterThan(0);
    for (const bat of cavern.drawn) {
      expect(bat.y).toBeLessThan(4 + CAVERN_BAT_GRID.height[1] + BAT_HEIGHT_SWING * 1.5 + 0.2);
    }
  });

  it("fades them out as dawn comes", () => {
    const { tracker } = run(NIGHT);
    let drawn = 0;
    for (let t = 0; t <= 4; t += 0.1) {
      drawn = 0;
      tracker.update(
        { world_seed: 7, now_s: START + 4.1 + t, dt: 0.1, camera_x: 0, camera_z: 0, conditions: { ...NIGHT, night: 0 }, samplers: LAND },
        () => drawn++,
      );
    }
    expect(drawn).toBe(0);
    expect(tracker.size).toBe(0);
  });
});
