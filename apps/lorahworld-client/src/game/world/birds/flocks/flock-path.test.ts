import { describe, expect, it } from "bun:test";
import { getBirdKindDefinition } from "../bird-kinds";
import { createFlockPath, flockPathPoint, FLOCK_PATH_SPEED_SHARE } from "./flock-path";
import { flockSpawnAt } from "./flock-spawns";

describe("flock path", () => {
  const songbird = getBirdKindDefinition("songbird");

  it("wanders round its anchor within its radius, at about its cruising pace", () => {
    for (let cell = 0; cell < 20; cell++) {
      const spawn = flockSpawnAt(9, cell, 2, 4);
      const path = createFlockPath(spawn, songbird);
      expect(path.radius).toBeLessThanOrEqual(songbird.flight.wander_radius * 1.3);
      const point = { x: 0, z: 0, height: 0 };
      let travelled = 0;
      let last = { ...flockPathPoint(path, spawn.start_s, point) };
      for (let t = 0.1; t <= 60; t += 0.1) {
        flockPathPoint(path, spawn.start_s + t, point);
        // The main circle (3/4 of the radius) and the smaller, faster loop on it
        expect(Math.hypot(point.x - spawn.anchor_x, point.z - spawn.anchor_z)).toBeLessThanOrEqual(
          path.radius * (0.75 + 0.25 * Math.SQRT2) + 1e-9,
        );
        expect(point.height).toBeGreaterThanOrEqual(songbird.flight.cruise_height[0] - path.height_swing);
        expect(point.height).toBeLessThanOrEqual(songbird.flight.cruise_height[1] + path.height_swing);
        travelled += Math.hypot(point.x - last.x, point.z - last.z);
        last = { ...point };
      }
      const pace = travelled / 60;
      expect(pace).toBeGreaterThan(songbird.flight.cruise_speed * FLOCK_PATH_SPEED_SHARE * 0.4);
      expect(pace).toBeLessThan(songbird.flight.cruise_speed * 1.4);
    }
  });

  it("is a pure function of the flock and the clock", () => {
    const spawn = flockSpawnAt(9, 1, 1, 4);
    const a = flockPathPoint(createFlockPath(spawn, songbird), spawn.start_s + 33.3, { x: 0, z: 0, height: 0 });
    const b = flockPathPoint(createFlockPath(spawn, songbird), spawn.start_s + 33.3, { x: 0, z: 0, height: 0 });
    expect(a).toEqual(b);
  });
});
