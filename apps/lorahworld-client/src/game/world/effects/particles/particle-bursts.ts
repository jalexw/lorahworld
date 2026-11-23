// particle-bursts.ts
//
// A burst of particles as data — which recipe, how many, from where across
// the effect (its point, a sphere or a disc round it, its ring's edge, a
// path it took, a cone it filled) and which way they fly (bursting out,
// rising, falling, sweeping outward, drawn inward, swirling, streaming
// along its heading; the geometry is `particle-placement.ts`) — and the
// pure function that deals it into the pools with an effect's own place,
// reach, heading and colours. A burst spread over time (a zone burning for
// seconds) is a stream: see `particle-streams.ts`.

import { linearRgb, type TLinearRgb } from "@/game/world/life/shared/life-colors";
import type { IParticlePool } from "./particle-pool";
import { emitParticle, type IParticleSpawn } from "./particle-pool";
import { aimBurstParticle, placeBurstParticle } from "./particle-placement";
import {
  getParticleRecipe,
  type ParticleLayer,
  type ParticleRecipeId,
  type TParticleColor,
} from "./particle-recipes";

type TVector3 = readonly [number, number, number];

export type TParticleShape = "point" | "sphere" | "disc" | "ring" | "path" | "cone";
export type TParticleMotion =
  | "burst"
  | "rise"
  | "fall"
  | "outward"
  | "inward"
  | "swirl"
  | "along"
  | "still";

export interface IParticleBurst {
  readonly recipe: ParticleRecipeId;
  readonly count: number;
  readonly shape: TParticleShape;
  /** The shape's size: this many blocks, plus `radius_share` of the effect's own radius. */
  readonly radius?: number;
  readonly radius_share?: number;
  /** Lifted this far above the effect's position. */
  readonly lift?: number;
  readonly motion: TParticleMotion;
  /** How fast they set off, at least and at most. */
  readonly speed: readonly [number, number];
  /** Spread over this many seconds — or over the whole effect — instead of all at once. */
  readonly over_seconds?: number | "effect";
}

/** The two colours a `main` / `accent` particle takes, linear rgb. */
export interface IParticlePalette {
  readonly main: TLinearRgb;
  readonly accent: TLinearRgb;
}

/** Where and how an effect sheds its particles. */
export interface IParticleEmitContext {
  readonly origin: TVector3;
  /** The effect's reach (0: just the point). */
  readonly radius: number;
  /** The way it went, for a `path` shape (and the heading of `along` along it). */
  readonly path?: readonly TVector3[];
  /** Its heading, for a cone and for `along` (a unit vector). */
  readonly direction?: TVector3;
  /** A cone's half width (radians). */
  readonly half_angle?: number;
  readonly palette: IParticlePalette;
  /** Scales the particles' size and speed (a small ember's burst is smaller). */
  readonly scale: number;
  readonly random: () => number;
}

export type TParticlePools = Record<ParticleLayer, IParticlePool>;

const hexCache = new Map<string, TLinearRgb>();

/** A recipe colour as linear rgb, the palette's for `main` / `accent`. */
export function resolveParticleColor(color: TParticleColor, palette: IParticlePalette): TLinearRgb {
  if (color === "main") return palette.main;
  if (color === "accent") return palette.accent;
  let rgb: TLinearRgb | undefined = hexCache.get(color);
  if (!rgb) {
    rgb = linearRgb(color);
    hexCache.set(color, rgb);
  }
  return rgb;
}

/** A palette from two sRGB hex colours. */
export function particlePalette(main: string, accent: string): IParticlePalette {
  return { main: linearRgb(main), accent: linearRgb(accent) };
}

function between(random: () => number, [low, high]: readonly [number, number]): number {
  return low + (high - low) * random();
}

const scratchPosition: [number, number, number] = [0, 0, 0];
const scratchDirection: [number, number, number] = [0, 0, 0];
const spawn: IParticleSpawn = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size_start: 0, size_end: 0,
  r: 0, g: 0, b: 0, r_end: 0, g_end: 0, b_end: 0, alpha: 0, gravity: 0, drag: 0,
};

/**
 * Deal `count` particles of `burst` (its own count by default) into the
 * pools, placed and sent off as its shape and motion say for the effect in
 * `context`.
 */
export function emitParticleBurst(
  pools: TParticlePools,
  burst: IParticleBurst,
  context: IParticleEmitContext,
  count: number = burst.count,
): void {
  const recipe = getParticleRecipe(burst.recipe);
  const pool: IParticlePool = pools[recipe.layer];
  const start: TLinearRgb = resolveParticleColor(recipe.colors[0], context.palette);
  const end: TLinearRgb = resolveParticleColor(recipe.colors[1], context.palette);
  const { random, scale } = context;
  const reach: number = (burst.radius ?? 0) + (burst.radius_share ?? 0) * context.radius;
  const lift: number = burst.lift ?? 0;
  const size: number = Math.max(0.3, Math.sqrt(scale));
  const p = scratchPosition;
  const d = scratchDirection;
  for (let i = 0; i < count; i++) {
    const along = placeBurstParticle(burst.shape, reach, context, p);
    p[1] += lift;
    aimBurstParticle(burst.motion, p, along, context, d);
    const speed: number = between(random, burst.speed) * scale;
    spawn.x = p[0];
    spawn.y = p[1];
    spawn.z = p[2];
    spawn.vx = d[0] * speed;
    spawn.vy = d[1] * speed;
    spawn.vz = d[2] * speed;
    spawn.life = between(random, recipe.life);
    spawn.size_start = recipe.size[0] * size * (0.75 + random() * 0.5);
    spawn.size_end = recipe.size[1] * size;
    spawn.r = start[0];
    spawn.g = start[1];
    spawn.b = start[2];
    spawn.r_end = end[0];
    spawn.g_end = end[1];
    spawn.b_end = end[2];
    spawn.alpha = recipe.alpha;
    spawn.gravity = recipe.gravity;
    spawn.drag = recipe.drag;
    emitParticle(pool, spawn);
  }
}
