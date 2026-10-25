import { describe, expect, it } from "bun:test";
import { getBirdKindDefinition } from "../bird-kinds";
import { createBirdPose } from "../bird-pose";
import { refreshBoidFloors, stepBoids, type IBoid } from "./boids";
import { advanceFlock, createFlock, flockBoidsParams, type IFlockState } from "./flock";
import { isBirdGliding } from "./flock-bird-steps";
import { flockBirdPose } from "./flock-pose";
import { flockSpawnAt } from "./flock-spawns";

const FLAT = (): number => 2;
const songbird = getBirdKindDefinition("songbird");

function boid(x: number, z: number): IBoid {
  return { x, y: 10, z, vx: 0, vy: 0, vz: 5, ox: 0, oy: 0, oz: 0, turn_rate: 0, settled: false, floor: null };
}

function liveFlock(cell = 3): IFlockState {
  const spawn = flockSpawnAt(42, cell, 0, 6);
  const flock = createFlock(spawn, songbird, spawn.start_s + 20, FLAT);
  flock.presence = 1;
  return flock;
}

describe("boids", () => {
  it("push apart when crowded and keep above the floor", () => {
    const boids = [boid(0, 0), boid(0.05, 0), boid(-0.05, 0.02)];
    const params = { ...flockBoidsParams(songbird), clearance: 4 };
    for (let i = 0; i < 100; i++) {
      refreshBoidFloors(boids, i, 4, () => 2);
      stepBoids(boids, { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0, spread: 1 }, params, 0.05);
    }
    for (let i = 0; i < boids.length; i++) {
      expect(boids[i]!.y).toBeGreaterThan(2 + params.clearance * 0.5);
      for (let j = i + 1; j < boids.length; j++) {
        const a = boids[i]!;
        const b = boids[j]!;
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(0.1);
      }
      const speed = Math.hypot(boids[i]!.vx, boids[i]!.vy, boids[i]!.vz);
      expect(speed).toBeGreaterThanOrEqual(params.min_speed - 1e-9);
      expect(speed).toBeLessThanOrEqual(params.max_speed + 1e-9);
    }
  });
});

describe("a flock", () => {
  it("is laid out the same way for the same flock and moment", () => {
    const a = liveFlock();
    const b = liveFlock();
    expect(a.birds.map((bird) => [bird.x, bird.y, bird.z])).toEqual(b.birds.map((bird) => [bird.x, bird.y, bird.z]));
    expect(a.birds.length).toBeGreaterThanOrEqual(songbird.flock_size[0]);
    expect(a.birds.length).toBeLessThanOrEqual(songbird.flock_size[1]);
  });

  it("stays together round its path, over the ground, for minutes", () => {
    const flock = liveFlock();
    for (let t = 0; t < 120; t += 0.5) {
      advanceFlock(flock, flock.sim_time + 0.5, FLAT);
      for (const bird of flock.birds) {
        expect(Math.hypot(bird.x - flock.target.x, bird.z - flock.target.z)).toBeLessThan(25);
        expect(bird.y).toBeGreaterThan(2);
      }
    }
  });

  it("flies roughly level and banks into its turns, flapping in bouts", () => {
    const flock = liveFlock(5);
    const pose = createBirdPose();
    let glides = 0;
    let banked = 0;
    for (let t = 0; t < 30; t += 0.25) {
      advanceFlock(flock, flock.sim_time + 0.25, FLAT);
      for (let i = 0; i < flock.birds.length; i++) {
        expect(flockBirdPose(flock, i, flock.sim_time, pose)).toBe(true);
        expect(Math.abs(pose.pitch)).toBeLessThanOrEqual(0.6);
        expect(Math.abs(pose.roll)).toBeLessThanOrEqual(0.9);
        banked += Math.abs(pose.roll) > 0.05 ? 1 : 0;
        glides += isBirdGliding(flock.birds[i]!, songbird.flight.glide_share, flock.sim_time) ? 1 : 0;
      }
    }
    expect(banked).toBeGreaterThan(0);
    expect(glides).toBeGreaterThan(0);
  });

  it("comes home to its nest at dusk, each bird settling into it", () => {
    const flock = liveFlock(2);
    flock.nest = [flock.target.x + 20, 8, flock.target.z - 10];
    for (let t = 0; t < 60; t += 0.25) {
      flock.roost = Math.min(1, t / 10);
      advanceFlock(flock, flock.sim_time + 0.25, FLAT);
    }
    expect(flock.birds.every((bird) => bird.settled)).toBe(true);
    const pose = createBirdPose();
    for (let t = 0; t < 2; t += 0.25) {
      advanceFlock(flock, flock.sim_time + 0.25, FLAT);
    }
    expect(flock.birds.some((_, i) => flockBirdPose(flock, i, flock.sim_time, pose))).toBe(false);
  });

  it("shows nothing while absent", () => {
    const flock = liveFlock();
    flock.presence = 0;
    expect(flockBirdPose(flock, 0, flock.sim_time, createBirdPose())).toBe(false);
  });
});
