import { describe, expect, it } from "bun:test";
import {
  FLOCK_ARRIVAL_SECONDS,
  FLOCK_CHANCE,
  FLOCK_GRID,
  flockLifeRamp,
  flockSpawnAt,
  flockSpawnsAlive,
  isFlockOut,
} from "./flock-spawns";

describe("flock spawns", () => {
  it("rolls the same flock for the same world, cell and slot", () => {
    expect(flockSpawnAt(7, 2, -3, 100)).toEqual(flockSpawnAt(7, 2, -3, 100));
    expect(flockSpawnAt(7, 2, -3, 100)).not.toEqual(flockSpawnAt(8, 2, -3, 100));
  });

  it("gathers over a spot inside its cell, arriving within its slot", () => {
    for (let slot = 0; slot < 50; slot++) {
      const spawn = flockSpawnAt(1, 4, 5, slot);
      expect(Math.floor(spawn.anchor_x / FLOCK_GRID.cell_size)).toBe(4);
      expect(Math.floor(spawn.anchor_z / FLOCK_GRID.cell_size)).toBe(5);
      expect(spawn.start_s).toBeGreaterThanOrEqual(slot * FLOCK_GRID.slot_seconds);
      expect(spawn.start_s).toBeLessThan((slot + 1) * FLOCK_GRID.slot_seconds);
      expect(spawn.end_s).toBeGreaterThan(spawn.start_s);
    }
  });

  it("thins out as the day's share falls, the highest rolls leaving first", () => {
    let out_full = 0;
    let out_half = 0;
    for (let cell = 0; cell < 400; cell++) {
      const spawn = flockSpawnAt(3, cell, 0, 10);
      const full = isFlockOut(spawn, 1);
      const half = isFlockOut(spawn, 0.5);
      if (half) {
        expect(full).toBe(true);
      }
      out_full += full ? 1 : 0;
      out_half += half ? 1 : 0;
      expect(isFlockOut(spawn, 0)).toBe(false);
    }
    expect(out_full / 400).toBeGreaterThan(FLOCK_CHANCE - 0.08);
    expect(out_full / 400).toBeLessThan(FLOCK_CHANCE + 0.08);
    expect(out_half).toBeLessThan(out_full * 0.7);
  });

  it("arrives and leaves over a few seconds", () => {
    const spawn = flockSpawnAt(1, 0, 0, 3);
    expect(flockLifeRamp(spawn, spawn.start_s)).toBe(0);
    expect(flockLifeRamp(spawn, spawn.start_s + FLOCK_ARRIVAL_SECONDS / 2)).toBeCloseTo(0.5);
    expect(flockLifeRamp(spawn, (spawn.start_s + spawn.end_s) / 2)).toBe(1);
    expect(flockLifeRamp(spawn, spawn.end_s)).toBe(0);
  });

  it("lists the flocks in the sky round a point, last slot's stragglers included", () => {
    const now = 10 * FLOCK_GRID.slot_seconds + 20;
    const alive = flockSpawnsAlive(5, 0, 0, 100, now);
    expect(alive.length).toBeGreaterThan(0);
    for (const spawn of alive) {
      expect(spawn.start_s).toBeLessThanOrEqual(now);
      expect(spawn.end_s).toBeGreaterThan(now);
    }
    expect(alive.some((spawn) => spawn.key.endsWith(",9"))).toBe(true);
    expect(flockSpawnsAlive(5, 0, 0, 100, now)).toEqual(alive);
  });
});
