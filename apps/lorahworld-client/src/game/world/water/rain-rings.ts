// rain-rings.ts
//
// Raindrops ringing the open water while it rains: the water is cut into
// square cells (two grids, the second offset by half a cell, so the rings
// never line up) and each cell, once every `RAIN_RING_PERIOD` on its own
// beat, rolls whether a drop lands in it this time and where — then a thin
// ring of foam spreads from there and fades before its cycle is out,
// always inside its cell. The chance follows the rain (`rainRingDensity`:
// none when dry or snowing, more in a storm) and the rings fade out
// toward `RAIN_RING_FADE_DISTANCE` from the camera, where they would only
// shimmer. Deterministic: a pure function of the water's clock and the
// position, drawn by the water shader (its GLSL is written here from the
// same constants) at no cost per drop. `rainRingFoam` is the same pattern
// in TypeScript for the tests.

/** The side of a ring cell, world units. */
export const RAIN_RING_CELL = 1.5 as const satisfies number;
/** How often each cell rolls for a drop, seconds. */
export const RAIN_RING_PERIOD = 1.1 as const satisfies number;
/** A ring's radius as it lands, and how far it spreads by the end of its cycle. */
export const RAIN_RING_START_RADIUS = 0.03 as const satisfies number;
export const RAIN_RING_SPREAD = 0.3 as const satisfies number;
/** How thick a ring is drawn, world units. */
export const RAIN_RING_WIDTH = 0.07 as const satisfies number;
/** Rings fade out by this far from the camera, world units. */
export const RAIN_RING_FADE_DISTANCE = 26 as const satisfies number;
/** The chance a cell rings per cycle in ordinary rain (more in a storm), and its cap. */
export const RAIN_RING_CHANCE_PER_RAIN = 0.55 as const satisfies number;
export const RAIN_RING_MAX_CHANCE = 0.9 as const satisfies number;
/** Cycles after which a cell's rolls repeat (keeps the hash's inputs small). */
const RAIN_RING_CYCLE_WRAP = 509;

/** How far a ring reaches from where its drop landed (its last radius plus its width). */
export const RAIN_RING_REACH: number = RAIN_RING_START_RADIUS + RAIN_RING_SPREAD + RAIN_RING_WIDTH;

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

/**
 * The chance a cell rings per cycle for the weather: the rain's
 * intensity (`precipitation`, 1 rain, 1.6 storm) less the share falling
 * as snow.
 */
export function rainRingDensity(precipitation: number, snow: number): number {
  const rain: number = Math.max(0, Number.isFinite(precipitation) ? precipitation : 0) * (1 - clamp01(snow));
  return Math.min(RAIN_RING_MAX_CHANCE, rain * RAIN_RING_CHANCE_PER_RAIN);
}

function glslFloat(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`;
}

/** The hash the shader rolls with (mirrored by `rainHash` for the tests). */
const HASH_GLSL = "fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)";

/**
 * GLSL for `float rainRingFoam(vec2 p, float t, float chance, vec3 eye)`:
 * how much foam the rain's rings lay at world (x, z) `p` at time `t`.
 */
export function rainRingsGlsl(): string {
  const margin: number = RAIN_RING_REACH / RAIN_RING_CELL;
  return /* glsl */ `
float rainHash(vec2 p) {
  return ${HASH_GLSL};
}

float rainRingLayer(vec2 p, float t, float chance, float layer) {
  vec2 q = p / ${glslFloat(RAIN_RING_CELL)} + vec2(0.5 * layer);
  vec2 cell = floor(q) + vec2(17.0, 31.0) * layer;
  float cycle = t / ${glslFloat(RAIN_RING_PERIOD)} + rainHash(cell);
  float n = mod(floor(cycle), ${glslFloat(RAIN_RING_CYCLE_WRAP)});
  float age = fract(cycle);
  vec2 roll = cell + vec2(n * 0.618, n * 1.37);
  if (rainHash(roll) >= chance) {
    return 0.0;
  }
  vec2 landed = vec2(rainHash(roll + 3.1), rainHash(roll + 7.7));
  vec2 center = ${glslFloat(margin)} + landed * ${glslFloat(1 - 2 * margin)};
  float radius = (${glslFloat(RAIN_RING_START_RADIUS)} + age * ${glslFloat(RAIN_RING_SPREAD)}) / ${glslFloat(RAIN_RING_CELL)};
  float off = abs(distance(fract(q), center) - radius) * ${glslFloat(RAIN_RING_CELL)};
  return (1.0 - smoothstep(0.0, ${glslFloat(RAIN_RING_WIDTH)}, off)) * (1.0 - age);
}

float rainRingFoam(vec2 p, float t, float chance, vec3 eye) {
  if (chance <= 0.0) {
    return 0.0;
  }
  float near = 1.0 - smoothstep(${glslFloat(RAIN_RING_FADE_DISTANCE * 0.6)}, ${glslFloat(RAIN_RING_FADE_DISTANCE)}, distance(p, eye.xz));
  if (near <= 0.0) {
    return 0.0;
  }
  float ring = max(rainRingLayer(p, t, chance, 0.0), rainRingLayer(p, t, chance, 1.0));
  return step(0.3, ring * near);
}
`;
}

/** The shader's hash, in TypeScript. */
export function rainHash(x: number, y: number): number {
  const value: number = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** One grid's ring at (x, z) — `rainRingLayer` in TypeScript (before the camera fade). */
export function rainRingLayer(x: number, z: number, t: number, chance: number, layer: 0 | 1): number {
  const margin: number = RAIN_RING_REACH / RAIN_RING_CELL;
  const qx: number = x / RAIN_RING_CELL + 0.5 * layer;
  const qz: number = z / RAIN_RING_CELL + 0.5 * layer;
  const cx: number = Math.floor(qx) + 17 * layer;
  const cz: number = Math.floor(qz) + 31 * layer;
  const cycle: number = t / RAIN_RING_PERIOD + rainHash(cx, cz);
  const n: number = Math.floor(cycle) % RAIN_RING_CYCLE_WRAP;
  const age: number = cycle - Math.floor(cycle);
  const rx: number = cx + n * 0.618;
  const rz: number = cz + n * 1.37;
  if (rainHash(rx, rz) >= chance) {
    return 0;
  }
  const centerX: number = margin + rainHash(rx + 3.1, rz + 3.1) * (1 - 2 * margin);
  const centerZ: number = margin + rainHash(rx + 7.7, rz + 7.7) * (1 - 2 * margin);
  const radius: number = (RAIN_RING_START_RADIUS + age * RAIN_RING_SPREAD) / RAIN_RING_CELL;
  const distance: number = Math.hypot(qx - Math.floor(qx) - centerX, qz - Math.floor(qz) - centerZ);
  const off: number = Math.abs(distance - radius) * RAIN_RING_CELL;
  const t01: number = clamp01(off / RAIN_RING_WIDTH);
  return (1 - t01 * t01 * (3 - 2 * t01)) * (1 - age);
}

/** The rings' foam at (x, z), 0 or 1 like the shader's, seen from `eye` (x, z). */
export function rainRingFoam(x: number, z: number, t: number, chance: number, eye_x: number, eye_z: number): number {
  if (chance <= 0) {
    return 0;
  }
  const d: number = Math.hypot(x - eye_x, z - eye_z);
  const edge0: number = RAIN_RING_FADE_DISTANCE * 0.6;
  const k: number = clamp01((d - edge0) / (RAIN_RING_FADE_DISTANCE - edge0));
  const near: number = 1 - k * k * (3 - 2 * k);
  if (near <= 0) {
    return 0;
  }
  const ring: number = Math.max(rainRingLayer(x, z, t, chance, 0), rainRingLayer(x, z, t, chance, 1));
  return ring * near >= 0.3 ? 1 : 0;
}
