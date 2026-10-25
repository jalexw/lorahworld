import { describe, expect, test } from "bun:test";
import type { BufferAttribute } from "three";
import { createShootingStar, type IShootingStar } from "./shooting-stars";
import {
  SHOOTING_STAR_TRAIL_SHARE,
  createShootingStarGeometry,
  getShootingStarEnvelope,
  getShootingStarVisibility,
  writeShootingStarStreaks,
} from "./shooting-star-streaks";

function corner(positions: Float32Array, index: number): [number, number, number] {
  return [positions[index * 3]!, positions[index * 3 + 1]!, positions[index * 3 + 2]!];
}

function angleFrom(star: IShootingStar, p: [number, number, number]): number {
  const length = Math.hypot(...p);
  const dot = (p[0] * star.start_x + p[1] * star.start_y + p[2] * star.start_z) / length;
  return Math.acos(Math.min(1, dot));
}

/** A meteor due north at 45°, flying straight down the sky, halfway through. */
function meteor(progress: number): IShootingStar {
  const star = createShootingStar();
  const s = Math.SQRT1_2;
  Object.assign(star, {
    start_x: 0, start_y: s, start_z: -s,
    tangent_x: 0, tangent_y: -s, tangent_z: -s,
    length: 0.3, duration_ms: 800, brightness: 0.8, progress,
  });
  return star;
}

describe("shooting star streaks", () => {
  test("show only on clear, dark nights", () => {
    expect(getShootingStarVisibility(0)).toBe(0);
    expect(getShootingStarVisibility(0.25)).toBe(0); // fog's starlight
    expect(getShootingStarVisibility(1)).toBe(1);
  });

  test("flare in quickly and fade out", () => {
    expect(getShootingStarEnvelope(0)).toBe(0);
    expect(getShootingStarEnvelope(0.3)).toBe(1);
    expect(getShootingStarEnvelope(0.99)).toBeLessThan(0.05);
  });

  test("run from the trail's tail to the head along the meteor's path, widest at the head", () => {
    const geometry = createShootingStarGeometry(3);
    const positions = (geometry.getAttribute("position") as BufferAttribute).array as Float32Array;
    const brightness = (geometry.getAttribute("streakBrightness") as BufferAttribute).array as Float32Array;
    const star = meteor(0.5);
    writeShootingStarStreaks([star], 1, positions, brightness);
    const tail = corner(positions, 0);
    const head = corner(positions, 2);
    expect(angleFrom(star, head)).toBeCloseTo(0.3 * 0.5, 2);
    expect(angleFrom(star, tail)).toBeCloseTo(0.3 * (0.5 - SHOOTING_STAR_TRAIL_SHARE), 2);
    // Flying down the sky: the head is below the tail
    expect(head[1]).toBeLessThan(tail[1]);
    const headWidth = Math.hypot(...corner(positions, 3).map((v, i) => v - head[i]!) as [number, number, number]);
    const tailWidth = Math.hypot(...corner(positions, 1).map((v, i) => v - tail[i]!) as [number, number, number]);
    expect(headWidth).toBeGreaterThan(tailWidth);
    expect(brightness[0]).toBeCloseTo(0.8 * getShootingStarEnvelope(0.5));
  });

  test("collapse the quads no meteor is using", () => {
    const geometry = createShootingStarGeometry(2);
    const positions = (geometry.getAttribute("position") as BufferAttribute).array as Float32Array;
    const brightness = (geometry.getAttribute("streakBrightness") as BufferAttribute).array as Float32Array;
    writeShootingStarStreaks([meteor(0.5), meteor(0.7)], 2, positions, brightness);
    writeShootingStarStreaks([meteor(0.5)], 1, positions, brightness);
    expect(Array.from(brightness.slice(4))).toEqual([0, 0, 0, 0]);
    expect(Array.from(positions.slice(12)).every((v) => v === 0)).toBeTrue();
    expect(geometry.getIndex()!.count).toBe(12);
  });
});
