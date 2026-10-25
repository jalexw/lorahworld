import { describe, expect, it } from "bun:test";
import { Matrix4, Vector3 } from "three";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { restingHeight } from "../shared/resting-height";
import { canopyUndersidesOf, selectLeafEmitters, type ISelectedLeafEmitter } from "./leaf-emitters";
import { createLeafPool, findFreeLeafSlot, spawnLeaf } from "./leaf-pool";
import {
  leafEmissionRate,
  LEAF_REST_LIFT,
  stepLeafPool,
  type ILeafStepInput,
  type ILeafWind,
} from "./leaf-pool-step";
import { createLeafPoseScratch, leafVisibility, writeLeafMatrix } from "./leaf-pose";

const CALM: ILeafWind = { x: 1, z: 0, speed: 0, gust: 0, strength: 0 };
const BREEZE: ILeafWind = { x: 1, z: 0, speed: 4, gust: 1, strength: 0.6 };

describe("leaf emitters", () => {
  it("are the lowest autumn or cherry leaf of each column", () => {
    const emitters = canopyUndersidesOf([
      createWorldBlock("MAPLE_LEAVES", [0, 6, 0]),
      createWorldBlock("MAPLE_LEAVES", [0, 5, 0]),
      createWorldBlock("CHERRY_LEAVES", [1, 7, 0]),
      createWorldBlock("LEAVES", [2, 5, 0]),
      createWorldBlock("ASPEN_LEAVES", [3, 4, 0]),
    ]);
    expect(emitters.map((e) => [e.x, e.y, e.kind]).sort()).toEqual([
      [0, 5, "maple"],
      [1, 7, "cherry"],
      [3, 4, "aspen"],
    ]);
  });

  it("are picked nearest first, within reach, over known ground below them", () => {
    const emitters = canopyUndersidesOf([
      createWorldBlock("MAPLE_LEAVES", [0, 6, 0]),
      createWorldBlock("MAPLE_LEAVES", [5, 6, 0]),
      createWorldBlock("MAPLE_LEAVES", [100, 6, 0]),
      createWorldBlock("MAPLE_LEAVES", [2, 6, 0]),
    ]);
    const picked = selectLeafEmitters(emitters, 0, 0, (e) => (e.x === 2 ? null : 1));
    expect(picked.map((e) => e.x)).toEqual([0, 5]);
    expect(picked[0]!.ground).toBe(1);
    // A canopy below its ground (buried) sheds nothing
    expect(selectLeafEmitters(emitters, 0, 0, () => 10)).toEqual([]);
  });
});

describe("resting height", () => {
  it("is the ground, or the water over it, and unknown off the loaded terrain", () => {
    const samplers = { height: () => 1, water: (x: number) => (x > 5 ? 1.5 : null), surface: () => "GRASS" as const };
    expect(restingHeight(0, 0, samplers)).toBe(1);
    expect(restingHeight(6, 0, samplers)).toBe(1.5);
    expect(restingHeight(0, 0, { ...samplers, surface: () => null })).toBeNull();
  });
});

const EMITTER: ISelectedLeafEmitter = { x: 0, y: 6, z: 0, kind: "maple", ground: 1 };

function input(overrides: Partial<ILeafStepInput> = {}): ILeafStepInput {
  return { emitters: [EMITTER], wind: CALM, delta: 1 / 30, camera_x: 0, camera_z: 0, keep_radius: 40, ...overrides };
}

describe("leaf pool", () => {
  it("lets leaves go at a steady rate, faster in a gust", () => {
    expect(leafEmissionRate(10, BREEZE)).toBeGreaterThan(leafEmissionRate(10, CALM) * 2);
    const pool = createLeafPool(64);
    for (let i = 0; i < 300; i++) {
      stepLeafPool(pool, input({ emitters: Array(20).fill(EMITTER) }));
    }
    // 20 columns at the still-air rate for 10 s, give or take
    expect(pool.live).toBeGreaterThan(5);
    expect(pool.live).toBeLessThan(25);
  });

  it("falls a leaf to the ground under its canopy, where it lies and then goes", () => {
    const pool = createLeafPool(4);
    spawnLeaf(pool, findFreeLeafSlot(pool), EMITTER);
    const still = input({ emitters: [] });
    let steps = 0;
    while (pool.landed[0]! < 0 && steps++ < 1000) {
      stepLeafPool(pool, still);
      expect(pool.y[0]!).toBeLessThanOrEqual(6);
    }
    expect(pool.y[0]).toBeCloseTo(1 + LEAF_REST_LIFT);
    // Without wind it stays under its canopy, give or take its sway
    expect(Math.abs(pool.x[0]! - 0.5)).toBeLessThan(1.5);
    for (let i = 0; i < 300; i++) {
      stepLeafPool(pool, still);
    }
    expect(pool.alive[0]).toBe(0);
    expect(pool.live).toBe(0);
  });

  it("carries leaves downwind", () => {
    const calm = createLeafPool(4);
    const windy = createLeafPool(4);
    spawnLeaf(calm, findFreeLeafSlot(calm), EMITTER);
    spawnLeaf(windy, findFreeLeafSlot(windy), EMITTER);
    for (let i = 0; i < 60; i++) {
      stepLeafPool(calm, input({ emitters: [] }));
      stepLeafPool(windy, input({ emitters: [], wind: BREEZE }));
    }
    expect(windy.x[0]! - calm.x[0]!).toBeGreaterThan(1);
  });

  it("looks up the ground again once blown off course", () => {
    const pool = createLeafPool(4);
    spawnLeaf(pool, findFreeLeafSlot(pool), EMITTER);
    const asked: number[] = [];
    for (let i = 0; i < 120; i++) {
      stepLeafPool(pool, input({ emitters: [], wind: BREEZE, groundAt: (x) => (asked.push(x), 3) }));
    }
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThan(20);
    expect(pool.ground[0]).toBe(3);
  });

  it("drops leaves blown out of reach of the camera", () => {
    const pool = createLeafPool(4);
    spawnLeaf(pool, findFreeLeafSlot(pool), EMITTER);
    stepLeafPool(pool, input({ emitters: [], camera_x: 100 }));
    expect(pool.live).toBe(0);
  });
});

describe("leaf pose", () => {
  it("grows a new leaf in and lays a landed one flat, then shrinks it away", () => {
    const pool = createLeafPool(2);
    spawnLeaf(pool, 0, EMITTER);
    expect(leafVisibility(pool, 0, 0, 0, 30, 5)).toBe(0);
    pool.age[0] = 2;
    expect(leafVisibility(pool, 0, 0, 0, 30, 5)).toBe(1);
    pool.landed[0] = 1;
    const matrix = writeLeafMatrix(pool, 0, 1, createLeafPoseScratch(), new Matrix4());
    // The quad's face (+z) now points up
    const normal = new Vector3(0, 0, 1).transformDirection(matrix);
    expect(normal.y).toBeCloseTo(1);
    pool.landed[0] = pool.linger[0]! + 5;
    expect(leafVisibility(pool, 0, 0, 0, 30, 5)).toBe(0);
    // Far from the camera, faded out
    pool.landed[0] = 1;
    expect(leafVisibility(pool, 0, 50, 0, 30, 5)).toBe(0);
  });
});
